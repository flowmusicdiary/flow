package expo.modules.flowsystem

import android.app.NotificationManager
import android.content.Context
import android.content.Intent
import android.provider.Settings
import androidx.core.content.ContextCompat
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition

class FlowSystemModule : Module() {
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

    OnDestroy {
      try { context.stopService(Intent(context, ListeningService::class.java)) } catch (_: Exception) {}
      previousFilter?.let { try { notifications.setInterruptionFilter(it) } catch (_: Exception) {} }
    }
  }
}
