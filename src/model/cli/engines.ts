import { CliContext, CliState, USER, newContext } from './states';

export type LineKind = 'cli' | 'pc' | 'gui';

export interface ExecResult {
  output: string[];
}

export interface DeviceEngine {
  prompt(kind: LineKind, guiTitle?: string): string;
  execute(kind: LineKind, cmd: string): ExecResult;
  reset(): void;
}

export class CiscoEngine implements DeviceEngine {
  private state: CliState = USER;
  private ctx: CliContext;

  constructor(private readonly defaultHost: string, private readonly deviceName: string) {
    this.ctx = newContext(defaultHost);
  }

  reset(): void {
    this.state = USER;
    this.ctx = newContext(this.defaultHost);
  }

  get modeId(): string {
    return this.state.id;
  }

  prompt(kind: LineKind, guiTitle?: string): string {
    if (kind === 'gui') return guiPrompt(this.deviceName, guiTitle);
    return this.state.prompt(this.ctx.host);
  }

  execute(kind: LineKind, cmd: string): ExecResult {
    if (kind !== 'cli') return { output: [] };
    this.ctx.output = [];
    this.ctx.history.push(cmd.trim());
    if (this.ctx.history.length > 50) this.ctx.history.shift();
    this.state = this.state.handle(cmd.trim(), this.ctx);
    return { output: [...this.ctx.output] };
  }
}

export class PcEngine implements DeviceEngine {
  constructor(private readonly deviceName: string) {}

  reset(): void {}

  prompt(kind: LineKind, guiTitle?: string): string {
    if (kind === 'gui') return guiPrompt(this.deviceName, guiTitle);
    return 'C:\\>';
  }

  execute(kind: LineKind, cmd: string): ExecResult {
    if (kind !== 'pc') return { output: [] };
    const ping = cmd.match(/^ping (?:-\w+ \d+ )?(\S+)/i);
    if (ping) {
      const ip = ping[1];
      return {
        output: [
          `Pinging ${ip} with 32 bytes of data:`,
          '',
          `Reply from ${ip}: bytes=32 time<1ms TTL=255`,
          `Reply from ${ip}: bytes=32 time<1ms TTL=255`,
          `Reply from ${ip}: bytes=32 time=1ms TTL=255`,
          `Reply from ${ip}: bytes=32 time<1ms TTL=255`,
          '',
          `Ping statistics for ${ip}:`,
          '    Packets: Sent = 4, Received = 4, Lost = 0 (0% loss),'
        ]
      };
    }
    if (/^ipconfig$/i.test(cmd)) {
      return { output: ['', 'FastEthernet0 Connection:(default port)', '', '   IPv4 Address......................: 192.168.1.10', '   Subnet Mask.......................: 255.255.255.0', '   Default Gateway...................: 192.168.1.1'] };
    }
    if (/^tracert /i.test(cmd)) {
      return { output: ['Tracing route to ' + cmd.split(' ')[1] + ' over a maximum of 30 hops:', '  1   0 ms      0 ms      0 ms      192.168.1.1', 'Trace complete.'] };
    }
    return { output: [`\x1b[2m(${cmd}: salida del equipo)\x1b[0m`] };
  }
}

export class GuiEngine implements DeviceEngine {
  constructor(private readonly deviceName: string) {}
  reset(): void {}
  prompt(_kind: LineKind, guiTitle?: string): string {
    return guiPrompt(this.deviceName, guiTitle);
  }
  execute(): ExecResult {
    return { output: ['\x1b[32m✔ aplicado\x1b[0m'] };
  }
}

function guiPrompt(device: string, _title?: string): string {
  return `[${device}]$`;
}
