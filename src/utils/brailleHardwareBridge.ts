/**
 * SBraille — Live Hardware Bridge for Refreshable Braille Displays
 * Supports browser-native WebHID (USB-HID Braille Page 0x41), WebSerial (USB-COM),
 * and Web Bluetooth (BLE) connections — with honest status reporting and pin diagnostics.
 */

export type BrailleBridgeTransport = 'hid' | 'serial' | 'ble' | 'none';

export interface BrailleBridgeStatus {
  connected: boolean;
  transport: BrailleBridgeTransport;
  deviceName: string;
  lastError: string | null;
  lastSentAt: string | null;
  bytesSentTotal: number;
}

export interface BrailleBridgeCapabilities {
  webHid: boolean;
  webSerial: boolean;
  webBluetooth: boolean;
}

export type BraillePinTestPattern = 'all-up' | 'checkerboard' | 'ascending-1-8' | 'clear';

/** Official USB Vendor IDs covering major Braille display brands in SBraille */
const KNOWN_BRAILLE_VENDOR_IDS = [
  0x0f4e, // Freedom Scientific
  0x1c71, // HumanWare
  0x0403, // FTDI (Orbit, older HIMS / Eurobraille / Help Tech)
  0x045e, // Generic HID fallback
  0x0483, // STMicro (STM32-based Braille displays incl. Orbit / Dot)
  0x1a86, // WCH serial chips
  0x10c4, // Silicon Labs CP210x
  0x2341, // Arduino / DIY Braille
  0x1fe4, // Handy Tech / Help Tech
  0x0798, // Optelec / Alva
  0x0904, // Eurobraille
  0x16c0, // Papenmeier / Generic HID
  0x2c6f  // APH
];

interface MinimalHIDDevice {
  productName?: string;
  opened: boolean;
  open: () => Promise<void>;
  close: () => Promise<void>;
  sendReport: (reportId: number, data: BufferSource) => Promise<void>;
}

interface MinimalSerialPort {
  open: (opts: { baudRate: number; dataBits?: number; stopBits?: number; parity?: 'none' | 'even' | 'odd' }) => Promise<void>;
  close: () => Promise<void>;
  writable: WritableStream<Uint8Array> | null;
}

interface MinimalBluetoothGattChar {
  writeValueWithoutResponse?: (v: BufferSource) => Promise<void>;
  writeValue: (v: BufferSource) => Promise<void>;
}

interface MinimalBluetoothDevice {
  name?: string;
  gatt?: {
    connect: () => Promise<{
      getPrimaryServices: () => Promise<Array<{
        getCharacteristics: () => Promise<Array<MinimalBluetoothGattChar & { properties?: { write?: boolean; writeWithoutResponse?: boolean } }>>;
      }>>;
    }>;
    disconnect: () => void;
    connected: boolean;
  };
}

export function getBrailleBridgeCapabilities(): BrailleBridgeCapabilities {
  if (typeof navigator === 'undefined') {
    return { webHid: false, webSerial: false, webBluetooth: false };
  }
  const nav = navigator as Navigator & { hid?: unknown; serial?: unknown; bluetooth?: unknown };
  return {
    webHid: Boolean(nav.hid),
    webSerial: Boolean(nav.serial),
    webBluetooth: Boolean(nav.bluetooth)
  };
}

/**
 * Generates standard hardware pin-test strings to spot stuck or weak piezoelectric pins.
 */
export function buildPinTestLine(pattern: BraillePinTestPattern, cellCount: number): {
  unicode: string;
  ascii: string;
} {
  const count = Math.max(4, Math.min(80, cellCount));
  if (pattern === 'all-up') {
    return {
      unicode: '⣿'.repeat(count),
      ascii: '='.repeat(count)
    };
  }
  if (pattern === 'checkerboard') {
    const uSeq = '⠕⠪';
    const aSeq = 'o[';
    return {
      unicode: uSeq.repeat(Math.ceil(count / 2)).slice(0, count),
      ascii: aSeq.repeat(Math.ceil(count / 2)).slice(0, count)
    };
  }
  if (pattern === 'ascending-1-8') {
    const uDots = ['⠁', '⠂', '⠄', '⠈', '⠐', '⠠', '⡀', '⢀'];
    const aDots = ['a', '1', '\'', '`', '"', ',', ' ', ' '];
    let u = '';
    let a = '';
    for (let i = 0; i < count; i++) {
      u += uDots[i % uDots.length];
      a += aDots[i % aDots.length];
    }
    return { unicode: u, ascii: a };
  }
  return {
    unicode: '⠀'.repeat(count),
    ascii: ' '.repeat(count)
  };
}

class BrailleHardwareBridge {
  private status: BrailleBridgeStatus = {
    connected: false,
    transport: 'none',
    deviceName: '',
    lastError: null,
    lastSentAt: null,
    bytesSentTotal: 0
  };
  private listeners = new Set<(s: BrailleBridgeStatus) => void>();
  private hidDevice: MinimalHIDDevice | null = null;
  private serialPort: MinimalSerialPort | null = null;
  private serialWriter: WritableStreamDefaultWriter<Uint8Array> | null = null;
  private bleDevice: MinimalBluetoothDevice | null = null;
  private bleChar: MinimalBluetoothGattChar | null = null;

  public getStatus(): BrailleBridgeStatus {
    return { ...this.status };
  }

  public subscribe(listener: (s: BrailleBridgeStatus) => void): () => void {
    this.listeners.add(listener);
    listener(this.getStatus());
    return () => {
      this.listeners.delete(listener);
    };
  }

  private emit(patch: Partial<BrailleBridgeStatus>) {
    this.status = { ...this.status, ...patch };
    const snap = this.getStatus();
    this.listeners.forEach((fn) => fn(snap));
  }

  public async connectUSBHID(): Promise<BrailleBridgeStatus> {
    const nav = navigator as Navigator & {
      hid?: {
        requestDevice: (opts: { filters: Array<{ usagePage?: number; vendorId?: number }> }) => Promise<MinimalHIDDevice[]>;
      };
    };
    if (!nav.hid) {
      const msg = 'WebHID is not supported in this browser. Use Chrome or Edge on Desktop, or try WebSerial.';
      this.emit({ lastError: msg });
      throw new Error(msg);
    }

    await this.disconnect();

    const filters: Array<{ usagePage?: number; vendorId?: number }> = [
      { usagePage: 0x41 }, // Official USB HID Braille Display Usage Page
      ...KNOWN_BRAILLE_VENDOR_IDS.map((vendorId) => ({ vendorId }))
    ];
    const devices = await nav.hid.requestDevice({ filters });
    const device = devices[0];
    if (!device) {
      throw new Error('No Braille display was selected.');
    }

    if (!device.opened) {
      await device.open();
    }
    this.hidDevice = device;
    this.emit({
      connected: true,
      transport: 'hid',
      deviceName: device.productName || 'USB-HID Braille Display',
      lastError: null
    });
    return this.getStatus();
  }

  public async connectSerial(baudRate = 9600): Promise<BrailleBridgeStatus> {
    const nav = navigator as Navigator & {
      serial?: {
        requestPort: () => Promise<MinimalSerialPort>;
      };
    };
    if (!nav.serial) {
      const msg = 'WebSerial is not supported in this browser. Use Chrome or Edge on Desktop.';
      this.emit({ lastError: msg });
      throw new Error(msg);
    }

    await this.disconnect();

    const port = await nav.serial.requestPort();
    await port.open({ baudRate, dataBits: 8, stopBits: 1, parity: 'none' });
    if (!port.writable) {
      await port.close();
      throw new Error('Selected serial port is not writable.');
    }
    this.serialPort = port;
    this.serialWriter = port.writable.getWriter();
    this.emit({
      connected: true,
      transport: 'serial',
      deviceName: `Serial Braille Display (${baudRate} baud)`,
      lastError: null
    });
    return this.getStatus();
  }

  public async connectBluetoothLE(): Promise<BrailleBridgeStatus> {
    const nav = navigator as Navigator & {
      bluetooth?: {
        requestDevice: (opts: {
          acceptAllDevices?: boolean;
          optionalServices?: string[];
        }) => Promise<MinimalBluetoothDevice>;
      };
    };
    if (!nav.bluetooth) {
      const msg = 'Web Bluetooth is not supported in this browser. Use Chrome/Edge or pair through Android TalkBack / BrailleBack.';
      this.emit({ lastError: msg });
      throw new Error(msg);
    }

    await this.disconnect();

    const device = await nav.bluetooth.requestDevice({
      acceptAllDevices: true,
      optionalServices: [
        '0000180a-0000-1000-8000-00805f9b34fb', // Device Information
        '6e400001-b5a3-f393-e0a9-e50e24dcca9e'  // Nordic UART Service (common on BLE Braille hardware)
      ]
    });
    if (!device.gatt) {
      throw new Error('Selected Bluetooth device does not expose a GATT server.');
    }
    const server = await device.gatt.connect();
    let writableChar: MinimalBluetoothGattChar | null = null;
    try {
      const services = await server.getPrimaryServices();
      for (const svc of services) {
        const chars = await svc.getCharacteristics();
        const found = chars.find((c) => c.properties?.writeWithoutResponse || c.properties?.write);
        if (found) {
          writableChar = found;
          break;
        }
      }
    } catch {
      // Some displays require pairing through OS TalkBack/VoiceOver rather than direct GATT
    }

    this.bleDevice = device;
    this.bleChar = writableChar;
    this.emit({
      connected: true,
      transport: 'ble',
      deviceName: device.name || 'Bluetooth Braille Display',
      lastError: writableChar
        ? null
        : 'Paired in browser, but no direct writable GATT channel was exposed. System TalkBack / VoiceOver can still read live Braille directly.'
    });
    return this.getStatus();
  }

  public async sendBrailleLine(
    line: string,
    encoding: 'ascii-brf' | 'unicode-utf8' = 'unicode-utf8'
  ): Promise<void> {
    if (!this.status.connected) return;
    const payloadStr = `${line}\r\n`;
    const encoder = new TextEncoder();
    const bytes =
      encoding === 'ascii-brf'
        ? Uint8Array.from(Array.from(payloadStr).map((ch) => (ch.charCodeAt(0) <= 0x7f ? ch.charCodeAt(0) : 0x20)))
        : encoder.encode(payloadStr);

    try {
      if (this.status.transport === 'hid' && this.hidDevice) {
        // Send compact report chunks (max 64 bytes per HID Braille report)
        const reportData = bytes.slice(0, Math.min(64, bytes.length));
        await this.hidDevice.sendReport(0, reportData);
      } else if (this.status.transport === 'serial' && this.serialWriter) {
        await this.serialWriter.write(bytes);
      } else if (this.status.transport === 'ble' && this.bleChar) {
        const chunk = bytes.slice(0, Math.min(20, bytes.length));
        if (this.bleChar.writeValueWithoutResponse) {
          await this.bleChar.writeValueWithoutResponse(chunk);
        } else {
          await this.bleChar.writeValue(chunk);
        }
      } else {
        return;
      }

      this.emit({
        lastError: null,
        lastSentAt: new Date().toISOString(),
        bytesSentTotal: this.status.bytesSentTotal + bytes.length
      });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Failed to write Braille line to hardware display.';
      this.emit({ lastError: msg });
      throw err;
    }
  }

  public async disconnect(): Promise<void> {
    try {
      if (this.serialWriter) {
        this.serialWriter.releaseLock();
      }
    } catch {
      // ignore
    }
    try {
      if (this.serialPort) {
        await this.serialPort.close();
      }
    } catch {
      // ignore
    }
    try {
      if (this.hidDevice?.opened) {
        await this.hidDevice.close();
      }
    } catch {
      // ignore
    }
    try {
      if (this.bleDevice?.gatt?.connected) {
        this.bleDevice.gatt.disconnect();
      }
    } catch {
      // ignore
    }

    this.hidDevice = null;
    this.serialPort = null;
    this.serialWriter = null;
    this.bleDevice = null;
    this.bleChar = null;

    this.emit({
      connected: false,
      transport: 'none',
      deviceName: '',
      lastError: null
    });
  }
}

export const brailleHardwareBridge = new BrailleHardwareBridge();
