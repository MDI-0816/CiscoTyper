import type { Device } from '../devices/catalog';
import { CiscoEngine, DeviceEngine, GuiEngine, PcEngine } from './engines';

export class EngineFactory {
  static create(device: Device): DeviceEngine {
    switch (device.profile) {
      case 'ios-router':
        return new CiscoEngine('Router', device.name);
      case 'ios-switch':
      case 'ios-l3':
        return new CiscoEngine('Switch', device.name);
      case 'asa-5505':
      case 'asa-5506':
        return new CiscoEngine('ciscoasa', device.name);
      case 'endpoint':
      case 'server':
      case 'mobile':
        return new PcEngine(device.name);
      default:
        return new GuiEngine(device.name);
    }
  }
}
