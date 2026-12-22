package expo.modules.flowsystem

import android.app.Activity
import android.app.NotificationManager
import android.net.Uri
import android.os.PowerManager
import android.provider.OpenableColumns
import android.content.Context
import android.content.ComponentName
import android.content.Intent
import android.content.pm.PackageManager
import android.provider.Settings
import androidx.core.content.ContextCompat
import expo.modules.kotlin.Promise
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition

class FlowSystemModule : Module() {
  private var pendingCreate: Promise? = null
  private var previousFilter: Int? = null

  private val context: Context
    get() = appContext.reactContext ?: throw IllegalStateException("No context")

  private val notifications: NotificationManager
    get() = context.getSystemService(Context.NOTIFICATION_SERVICE) as NotificationManager

  override fun definition() = ModuleDefinition {
    Name("FlowSystem")

    Function("startListening") { title: String, text: String, useMicrophone: Boolean ->
      val intent = Intent(context, ListeningService::class.java)
        .putExtra("title", title)
        .putExtra("text", text)
        .putExtra("mic", useMicrophone)
      try { ContextCompat.startForegroundService(context, intent) } catch (_: Exception) {}
    }

    Function("stopListening") {
      context.stopService(Intent(context, ListeningService::class.java))
    }

    Function("hasDndAccess") { notifications.isNotificationPolicyAccessGranted }

    Function("openDndSettings") {
      val intent = Intent(Settings.ACTION_NOTIFICATION_POLICY_ACCESS_SETTINGS).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
      context.startActivity(intent)
    }

    Function("setDnd") { on: Boolean ->
      val nm = notifications
      if (!nm.isNotificationPolicyAccessGranted) return@Function false
      if (on) {
        if (previousFilter == null) previousFilter = nm.currentInterruptionFilter
        nm.setInterruptionFilter(NotificationManager.INTERRUPTION_FILTER_PRIORITY)
      } else {
        // Solo se devuelve el modo anterior si fue Flow quien lo cambió.
        previousFilter?.let { nm.setInterruptionFilter(it) }
        previousFilter = null
      }
      true
    }

    // Icono de la app: activa el alias claro u oscuro (ver plugins/withIconChoice.js).
    Function("getAppIcon") {
      val pm = context.packageManager
      val dark = ComponentName(context.packageName, "${context.packageName}.IconDark")
      if (pm.getComponentEnabledSetting(dark) == PackageManager.COMPONENT_ENABLED_STATE_ENABLED) "dark" else "light"
    }

    Function("setAppIcon") { icon: String ->
      val pm = context.packageManager
      val pkg = context.packageName
      val on = PackageManager.COMPONENT_ENABLED_STATE_ENABLED
      val off = PackageManager.COMPONENT_ENABLED_STATE_DISABLED
      try {
        pm.setComponentEnabledSetting(ComponentName(pkg, "$pkg.IconDark"), if (icon == "dark") on else off, PackageManager.DONT_KILL_APP)
        pm.setComponentEnabledSetting(ComponentName(pkg, "$pkg.IconLight"), if (icon == "dark") off else on, PackageManager.DONT_KILL_APP)
        true
      } catch (_: Exception) { false }
    }

    // Copia automática: el usuario elige un archivo en cualquier nube (Google Drive, Proton
    // Drive, Dropbox…) o en el móvil. Flow guarda el permiso y sobrescribe ese archivo.
    AsyncFunction("createDocument") { name: String, promise: Promise ->
      val activity = appContext.currentActivity
      if (activity == null) { promise.resolve(null); return@AsyncFunction }
      pendingCreate?.resolve(null)
      pendingCreate = promise
      val intent = Intent(Intent.ACTION_CREATE_DOCUMENT)
        .addCategory(Intent.CATEGORY_OPENABLE)
        .setType("application/json")
        .putExtra(Intent.EXTRA_TITLE, name)
      try { activity.startActivityForResult(intent, REQ_CREATE) } catch (_: Exception) { pendingCreate = null; promise.resolve(null) }
    }

    OnActivityResult { _, payload ->
      if (payload.requestCode != REQ_CREATE) return@OnActivityResult
      val promise = pendingCreate ?: return@OnActivityResult
      pendingCreate = null
      val uri = payload.data?.data
      if (payload.resultCode != Activity.RESULT_OK || uri == null) { promise.resolve(null); return@OnActivityResult }
      try {
        context.contentResolver.takePersistableUriPermission(uri, Intent.FLAG_GRANT_READ_URI_PERMISSION or Intent.FLAG_GRANT_WRITE_URI_PERMISSION)
      } catch (_: Exception) {}
      var name = ""
      try {
        context.contentResolver.query(uri, arrayOf(OpenableColumns.DISPLAY_NAME), null, null, null)?.use { c ->
          if (c.moveToFirst()) name = c.getString(0) ?: ""
        }
      } catch (_: Exception) {}
      promise.resolve(mapOf("uri" to uri.toString(), "name" to name, "provider" to (uri.authority ?: "")))
    }

    AsyncFunction("writeDocument") { uri: String, text: String ->
      val u = Uri.parse(uri)
      val bytes = text.toByteArray(Charsets.UTF_8)
      val out = try { context.contentResolver.openOutputStream(u, "wt") } catch (_: Exception) { null }
        ?: context.contentResolver.openOutputStream(u, "w")
        ?: throw Exception("cannot open")
      out.use { it.write(bytes) }
      true
    }

    // ¿Está la pantalla encendida? Distingue «salir de Flow» de «bloquear el móvil».
    Function("isScreenOn") {
      (context.getSystemService(Context.POWER_SERVICE) as PowerManager).isInteractive
    }

    OnDestroy {
      try { context.stopService(Intent(context, ListeningService::class.java)) } catch (_: Exception) {}
      previousFilter?.let { try { notifications.setInterruptionFilter(it) } catch (_: Exception) {} }
    }
  }

  companion object {
    const val REQ_CREATE = 4711
  }
}
