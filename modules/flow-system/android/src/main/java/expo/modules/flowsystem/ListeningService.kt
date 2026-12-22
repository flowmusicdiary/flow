package expo.modules.flowsystem

import android.app.Notification
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.app.Service
import android.content.ComponentName
import android.content.Intent
import android.content.pm.PackageManager
import android.graphics.Bitmap
import android.graphics.Canvas
import android.content.pm.ServiceInfo
import android.os.Build
import android.os.IBinder

/**
 * Servicio en primer plano: mientras hay una sesión automática, Flow sigue escuchando
 * (micrófono o MIDI) aunque apagues la pantalla. Muestra una notificación fija.
 */
class ListeningService : Service() {
  override fun onBind(intent: Intent?): IBinder? = null

  override fun onStartCommand(intent: Intent?, flags: Int, startId: Int): Int {
    val title = intent?.getStringExtra("title") ?: "Flow"
    val text = intent?.getStringExtra("text") ?: ""
    val mic = intent?.getBooleanExtra("mic", true) ?: true
    val nm = getSystemService(NotificationManager::class.java)
    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
      nm.createNotificationChannel(NotificationChannel(CHANNEL, "Flow", NotificationManager.IMPORTANCE_LOW))
    }
    val open = packageManager.getLaunchIntentForPackage(packageName)?.let {
      PendingIntent.getActivity(this, 0, it, PendingIntent.FLAG_IMMUTABLE or PendingIntent.FLAG_UPDATE_CURRENT)
    }
    val builder = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) Notification.Builder(this, CHANNEL)
    else @Suppress("DEPRECATION") Notification.Builder(this)
    val notification = builder
      .setContentTitle(title)
      .setContentText(text)
      .setSmallIcon(smallIcon())
      .setLargeIcon(currentIcon())
      .setOngoing(true)
      .setContentIntent(open)
      .build()
    try {
      if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
        val type = if (mic) ServiceInfo.FOREGROUND_SERVICE_TYPE_MICROPHONE else ServiceInfo.FOREGROUND_SERVICE_TYPE_CONNECTED_DEVICE
        startForeground(ID, notification, type)
      } else {
        startForeground(ID, notification)
      }
    } catch (e: Exception) {
      // Si el sistema no lo permite, Flow sigue funcionando con la pantalla encendida.
      stopSelf()
    }
    return START_NOT_STICKY
  }

  /** Silueta para la barra de estado (Android la pinta de un color). */
  private fun smallIcon(): Int {
    val id = resources.getIdentifier("notification_icon", "drawable", packageName)
    return if (id != 0) id else applicationInfo.icon
  }

  /** El icono que el usuario tiene ahora en el inicio: claro u oscuro. */
  private fun currentIcon(): Bitmap? = try {
    val dark = ComponentName(packageName, "$packageName.IconDark")
    val darkOn = packageManager.getComponentEnabledSetting(dark) == PackageManager.COMPONENT_ENABLED_STATE_ENABLED
    val alias = ComponentName(packageName, "$packageName.${if (darkOn) "IconDark" else "IconLight"}")
    val d = packageManager.getActivityIcon(alias)
    val size = (64 * resources.displayMetrics.density).toInt()
    val b = Bitmap.createBitmap(size, size, Bitmap.Config.ARGB_8888)
    d.setBounds(0, 0, size, size)
    d.draw(Canvas(b))
    b
  } catch (_: Exception) { null }

  companion object {
    const val CHANNEL = "flow_listening"
    const val ID = 4242
  }
}
