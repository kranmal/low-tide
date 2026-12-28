import CoreHaptics
import UIKit

/// Plays the game's vibration patterns: milliseconds on, off, on and so on. A single short one is a crisp tick.
final class Buzzer {
  private let tick = UIImpactFeedbackGenerator(style: .light), click = UIImpactFeedbackGenerator(style: .medium)
  private var engine: CHHapticEngine?

  func play(_ pattern: String) {
    let p = pattern.split(separator: ",").prefix(20).compactMap { Double($0.trimmingCharacters(in: .whitespaces)) }.map { min(400, max(0, $0)) }
    guard let first = p.first else { return }
    if p.count == 1 && first <= 10 { (first < 8 ? tick : click).impactOccurred(); return }
    guard CHHapticEngine.capabilitiesForHardware().supportsHaptics else { return }
    var events: [CHHapticEvent] = [], at = 0.0
    for (i, ms) in p.enumerated() {
      if i % 2 == 0 {
        let feel = [CHHapticEventParameter(parameterID: .hapticIntensity, value: 0.8), CHHapticEventParameter(parameterID: .hapticSharpness, value: 0.4)]
        events.append(CHHapticEvent(eventType: .hapticContinuous, parameters: feel, relativeTime: at, duration: ms / 1000))
      }
      at += ms / 1000
    }
    do {
      if engine == nil {
        engine = try CHHapticEngine()
        engine?.playsHapticsOnly = true
        engine?.isAutoShutdownEnabled = true
      }
      try engine?.start()
      try engine?.makePlayer(with: CHHapticPattern(events: events, parameters: [])).start(atTime: 0)
    } catch { engine = nil }
  }
}
