import CoreAudioKit
import CoreMIDI
import ExpoModulesCore
import UIKit

/// MIDI en iPhone con CoreMIDI. Escucha todas las fuentes conectadas (USB y las de Bluetooth
/// que el sistema ya ha conectado) y avisa de cada nota pulsada. No guarda ni envía nada.
public class FlowMidiModule: Module {
  private var client = MIDIClientRef()
  private var port = MIDIPortRef()
  private var running = false
  private var connected: [MIDIEndpointRef] = []
  private var pendingScan: Promise?

  public func definition() -> ModuleDefinition {
    Name("FlowMidi")
    Events("onNote", "onDevices")

    Function("isSupported") { () -> Bool in true }

    AsyncFunction("start") { (_: [String]) in
      DispatchQueue.main.async { self.startListening() }
    }

    AsyncFunction("stop") {
      DispatchQueue.main.async { self.stopListening() }
    }

    // En iPhone los instrumentos Bluetooth MIDI se conectan desde el panel del sistema.
    // Cuando se cierra, devolvemos lo que haya conectado.
    AsyncFunction("scanBluetooth") { (_: Int, promise: Promise) in
      DispatchQueue.main.async { self.presentBluetoothPanel(promise) }
    }

    OnDestroy { self.stopListening() }
  }

  private func ensureClient() -> Bool {
    if client != 0 { return true }
    let status = MIDIClientCreateWithBlock("Flow" as CFString, &client) { [weak self] notification in
      if notification.pointee.messageID == .msgSetupChanged {
        DispatchQueue.main.async { self?.reconnect() }
      }
    }
    if status != noErr { client = 0; return false }
    let portStatus = MIDIInputPortCreateWithProtocol(client, "Flow input" as CFString, ._1_0, &port) { [weak self] list, _ in
      if FlowMidiModule.hasNoteOn(list) { self?.sendNote() }
    }
    if portStatus != noErr { port = 0; return false }
    return true
  }

  private static func hasNoteOn(_ list: UnsafePointer<MIDIEventList>) -> Bool {
    var found = false
    for packet in list.unsafeSequence() {
      let count = Int(packet.pointee.wordCount)
      withUnsafeBytes(of: packet.pointee.words) { raw in
        let words = raw.bindMemory(to: UInt32.self)
        for i in 0..<min(count, words.count) {
          let word = words[i]
          // MIDI 1.0 en paquete universal: tipo 2 = mensaje de canal de 32 bits.
          guard (word >> 28) & 0xF == 0x2 else { continue }
          let status = (word >> 16) & 0xF0
          let velocity = word & 0x7F
          if status == 0x90 && velocity > 0 { found = true }
        }
      }
    }
    return found
  }

  private func sendNote() {
    let at = Date().timeIntervalSince1970 * 1000
    sendEvent("onNote", ["at": at])
  }

  private func startListening() {
    guard ensureClient() else { return }
    running = true
    reconnect()
  }

  private func stopListening() {
    running = false
    for src in connected { MIDIPortDisconnectSource(port, src) }
    connected = []
  }

  private func reconnect() {
    guard running else { return }
    for src in connected { MIDIPortDisconnectSource(port, src) }
    connected = []
    var devices: [[String: String]] = []
    for i in 0..<MIDIGetNumberOfSources() {
      let src = MIDIGetSource(i)
      if src == 0 { continue }
      if MIDIPortConnectSource(port, src, nil) == noErr { connected.append(src) }
      devices.append(["id": FlowMidiModule.uniqueId(src), "name": FlowMidiModule.name(src)])
    }
    sendEvent("onDevices", ["devices": devices])
  }

  private static func name(_ obj: MIDIObjectRef) -> String {
    var value: Unmanaged<CFString>?
    if MIDIObjectGetStringProperty(obj, kMIDIPropertyDisplayName, &value) == noErr, let v = value {
      return v.takeRetainedValue() as String
    }
    return "MIDI"
  }

  private static func uniqueId(_ obj: MIDIObjectRef) -> String {
    var id: Int32 = 0
    MIDIObjectGetIntegerProperty(obj, kMIDIPropertyUniqueID, &id)
    return String(id)
  }

  private func presentBluetoothPanel(_ promise: Promise) {
    guard let root = FlowMidiModule.topController() else { promise.resolve([[String: String]]()); return }
    pendingScan?.resolve([[String: String]]())
    pendingScan = promise
    let panel = CABTMIDICentralViewController()
    let nav = UINavigationController(rootViewController: panel)
    let delegate = PanelDelegate.shared
    delegate.nav = nav
    delegate.onClose = { [weak self] in self?.finishScan() }
    panel.navigationItem.rightBarButtonItem = UIBarButtonItem(
      barButtonSystemItem: .done, target: delegate, action: #selector(PanelDelegate.done))
    nav.presentationController?.delegate = delegate
    root.present(nav, animated: true)
  }

  private func finishScan() {
    guard let promise = pendingScan else { return }
    pendingScan = nil
    var devices: [[String: String]] = []
    for i in 0..<MIDIGetNumberOfSources() {
      let src = MIDIGetSource(i)
      if src != 0 { devices.append(["id": FlowMidiModule.uniqueId(src), "name": FlowMidiModule.name(src)]) }
    }
    promise.resolve(devices)
  }

  private static func topController() -> UIViewController? {
    let scenes = UIApplication.shared.connectedScenes.compactMap { $0 as? UIWindowScene }
    let window = scenes.flatMap { $0.windows }.first { $0.isKeyWindow }
    var top = window?.rootViewController
    while let presented = top?.presentedViewController { top = presented }
    return top
  }
}

/// Cierra el panel de Bluetooth (botón OK o deslizando hacia abajo) y avisa.
private class PanelDelegate: NSObject, UIAdaptivePresentationControllerDelegate {
  static let shared = PanelDelegate()
  var onClose: (() -> Void)?
  weak var nav: UINavigationController?

  @objc func done() {
    nav?.dismiss(animated: true) { [weak self] in self?.onClose?() }
  }

  func presentationControllerDidDismiss(_ presentationController: UIPresentationController) {
    onClose?()
  }
}
