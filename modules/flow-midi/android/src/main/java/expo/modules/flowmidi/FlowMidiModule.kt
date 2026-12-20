package expo.modules.flowmidi

import android.annotation.SuppressLint
import android.bluetooth.BluetoothManager
import android.bluetooth.le.ScanCallback
import android.bluetooth.le.ScanFilter
import android.bluetooth.le.ScanResult
import android.bluetooth.le.ScanSettings
import android.content.Context
import android.content.pm.PackageManager
import android.media.midi.MidiDevice
import android.media.midi.MidiDeviceInfo
import android.media.midi.MidiManager
import android.media.midi.MidiOutputPort
import android.media.midi.MidiReceiver
import android.os.Handler
import android.os.Looper
import android.os.ParcelUuid
import expo.modules.kotlin.Promise
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition

/**
 * MIDI para Flow en Android: escucha los instrumentos conectados por USB o Bluetooth y avisa
 * cuando se pulsa una tecla (o el pedal). Solo se mira si hay actividad, no qué notas se tocan.
 */
class FlowMidiModule : Module() {
  private val main = Handler(Looper.getMainLooper())
  private val opened = mutableMapOf<String, MidiDevice>()
  private val ports = mutableListOf<MidiOutputPort>()
  private var callback: MidiManager.DeviceCallback? = null
  private var running = false
  private var lastNote = 0L

  private val context: Context
    get() = appContext.reactContext ?: throw IllegalStateException("No context")

  private val midi: MidiManager?
    get() = if (context.packageManager.hasSystemFeature(PackageManager.FEATURE_MIDI))
      context.getSystemService(Context.MIDI_SERVICE) as? MidiManager else null

  private val receiver = object : MidiReceiver() {
    override fun onSend(msg: ByteArray, offset: Int, count: Int, timestamp: Long) {
      var i = offset
      val end = offset + count
      while (i < end) {
        val status = msg[i].toInt() and 0xFF
        val kind = status and 0xF0
        val velocity = if (i + 2 < end) msg[i + 2].toInt() and 0x7F else 0
        if ((kind == 0x90 && velocity > 0) || kind == 0xB0) {
          val now = System.currentTimeMillis()
          // Como mucho unos 10 avisos por segundo: basta para saber que estás tocando.
          if (now - lastNote > 100) {
            lastNote = now
            sendEvent("onNote", mapOf("at" to now.toDouble()))
          }
          return
        }
        i++
      }
    }
  }

  private fun deviceName(info: MidiDeviceInfo): String {
    val p = info.properties
    return p.getString(MidiDeviceInfo.PROPERTY_NAME)
      ?: p.getString(MidiDeviceInfo.PROPERTY_PRODUCT)
      ?: "MIDI"
  }

  private fun emitDevices() {
    val list = opened.values.map { mapOf("id" to it.info.id.toString(), "name" to deviceName(it.info)) }
    sendEvent("onDevices", mapOf("devices" to list))
  }

  private fun attach(device: MidiDevice) {
    val key = device.info.id.toString()
    if (!running || opened.containsKey(key)) { if (!running) device.close(); return }
    opened[key] = device
    for (i in 0 until device.info.outputPortCount) {
      device.openOutputPort(i)?.let { port ->
        port.connect(receiver)
        ports.add(port)
      }
    }
    emitDevices()
  }

  private fun open(info: MidiDeviceInfo) {
    if (info.outputPortCount == 0) return
    midi?.openDevice(info, { d -> d?.let { attach(it) } }, main)
  }

  @SuppressLint("MissingPermission")
  private fun openBluetooth(address: String) {
    val m = midi ?: return
    val bt = (context.getSystemService(Context.BLUETOOTH_SERVICE) as? BluetoothManager)?.adapter ?: return
    try {
      val device = bt.getRemoteDevice(address)
      m.openBluetoothDevice(device, { d -> d?.let { attach(it) } }, main)
    } catch (e: Exception) {
      // Sin permiso o el instrumento no está cerca: se ignora y se sigue con el resto.
    }
  }

  private fun closeAll() {
    ports.forEach { try { it.disconnect(receiver); it.close() } catch (_: Exception) {} }
    ports.clear()
    opened.values.forEach { try { it.close() } catch (_: Exception) {} }
    opened.clear()
  }

  override fun definition() = ModuleDefinition {
    Name("FlowMidi")
    Events("onNote", "onDevices")

    Function("isSupported") { midi != null }

    AsyncFunction("start") { bluetoothIds: List<String> ->
      val m = midi ?: return@AsyncFunction
      main.post {
        running = true
        @Suppress("DEPRECATION")
        m.devices.forEach { open(it) }
        val cb = object : MidiManager.DeviceCallback() {
          override fun onDeviceAdded(info: MidiDeviceInfo) { open(info) }
          override fun onDeviceRemoved(info: MidiDeviceInfo) {
            opened.remove(info.id.toString())?.let { try { it.close() } catch (_: Exception) {} }
            emitDevices()
          }
        }
        callback = cb
        @Suppress("DEPRECATION")
        m.registerDeviceCallback(cb, main)
        bluetoothIds.forEach { openBluetooth(it) }
        emitDevices()
      }
    }

    AsyncFunction("stop") {
      main.post {
        running = false
        callback?.let { midi?.unregisterDeviceCallback(it) }
        callback = null
        closeAll()
      }
    }

    AsyncFunction("scanBluetooth") { seconds: Int, promise: Promise ->
      val scanner = (context.getSystemService(Context.BLUETOOTH_SERVICE) as? BluetoothManager)?.adapter?.bluetoothLeScanner
      if (scanner == null) {
        promise.resolve(emptyList<Map<String, String>>())
        return@AsyncFunction
      }
      val found = linkedMapOf<String, String>()
      val cb = object : ScanCallback() {
        @SuppressLint("MissingPermission")
        override fun onScanResult(type: Int, result: ScanResult) {
          val d = result.device
          found[d.address] = result.scanRecord?.deviceName ?: d.name ?: d.address
        }
      }
      val filter = ScanFilter.Builder()
        .setServiceUuid(ParcelUuid.fromString("03B80E5A-EDE8-4B33-A751-6CE34EC4C700"))
        .build()
      val settings = ScanSettings.Builder().setScanMode(ScanSettings.SCAN_MODE_LOW_LATENCY).build()
      try {
        @SuppressLint("MissingPermission")
        scanner.startScan(listOf(filter), settings, cb)
      } catch (e: SecurityException) {
        promise.reject("ERR_BLUETOOTH_PERMISSION", "Bluetooth permission denied", e)
        return@AsyncFunction
      }
      main.postDelayed({
        try {
          @SuppressLint("MissingPermission")
          scanner.stopScan(cb)
        } catch (_: Exception) {}
        promise.resolve(found.map { mapOf("id" to it.key, "name" to it.value) })
      }, seconds.coerceIn(2, 20) * 1000L)
    }

    OnDestroy {
      running = false
      callback?.let { try { midi?.unregisterDeviceCallback(it) } catch (_: Exception) {} }
      closeAll()
    }
  }
}
