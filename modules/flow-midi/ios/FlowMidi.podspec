Pod::Spec.new do |s|
  s.name           = 'FlowMidi'
  s.version        = '1.0.0'
  s.summary        = 'MIDI por USB y Bluetooth en iPhone para Flow'
  s.description    = 'MIDI por USB y Bluetooth en iPhone para Flow (CoreMIDI)'
  s.license        = 'GPL-3.0-only'
  s.author         = 'Flow'
  s.homepage       = 'https://github.com/flowmusicdiary/flow'
  s.platforms      = { :ios => '15.1' }
  s.swift_version  = '5.9'
  s.source         = { git: 'https://github.com/flowmusicdiary/flow.git' }
  s.static_framework = true
  s.dependency 'ExpoModulesCore'
  s.frameworks     = 'CoreMIDI', 'CoreAudioKit'
  s.source_files   = '**/*.{h,m,swift}'
  s.pod_target_xcconfig = { 'DEFINES_MODULE' => 'YES', 'SWIFT_COMPILATION_MODE' => 'wholemodule' }
end
