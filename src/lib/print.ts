export let activePrinterDevice: BluetoothDevice | null = null;
export let activePrinterCharacteristic: BluetoothRemoteGATTCharacteristic | null = null;

// UUID service yang umum dipakai printer thermal Bluetooth (ESC/POS)
const PRINTER_SERVICES = [
    "000018f0-0000-1000-8000-00805f9b34fb", // ESC/POS generik
    "0000ff00-0000-1000-8000-00805f9b34fb", // printer serial
    "0000ff02-0000-1000-8000-00805f9b34fb",
    "0000ffe0-0000-1000-8000-00805f9b34fb", // modul serial
    "0000fff0-0000-1000-8000-00805f9b34fb",
    "0000ae30-0000-1000-8000-00805f9b34fb",
    "49535343-fe7d-4ae5-8fa9-9fafd205e455", // BT serial generik
];

function isWritable(c: BluetoothRemoteGATTCharacteristic): boolean {
    return !!(c.properties.write || c.properties.writeWithoutResponse);
}

async function findWritableCharacteristic(
    server: BluetoothRemoteGATTServer
): Promise<BluetoothRemoteGATTCharacteristic | null> {
    const services = await server.getPrimaryServices();
    for (const service of services) {
        let chars: BluetoothRemoteGATTCharacteristic[] = [];
        try {
            chars = await service.getCharacteristics();
        } catch {
            continue;
        }
        const writable = chars.filter(isWritable);
        if (writable.length === 0) continue;
        // utamakan karakteristik standar ESC/POS (0x2af1) kalau ada
        const preferred = writable.find((c) => c.uuid.toLowerCase().includes("2af1"));
        return preferred || writable[0];
    }
    return null;
}

export async function connectPrinter(): Promise<boolean> {
    try {
        if (!navigator.bluetooth) {
            alert("Web Bluetooth tidak didukung di browser ini.");
            return false;
        }

        const device = await navigator.bluetooth.requestDevice({
            acceptAllDevices: true,
            optionalServices: PRINTER_SERVICES,
        });

        const server = await device.gatt?.connect();
        if (!server) return false;

        activePrinterDevice = device;

        // Cari karakteristik yang benar-benar bisa ditulisi (bukan simulasi)
        let characteristic: BluetoothRemoteGATTCharacteristic | null = null;
        try {
            characteristic = await findWritableCharacteristic(server);
        } catch (e) {
            console.warn("Gagal membaca service printer:", e);
        }
        activePrinterCharacteristic = characteristic;

        if (!characteristic) {
            console.warn(
                "Printer tersambung tapi karakteristik tulis tidak ditemukan. " +
                "Struk akan dikirim lewat RawBT (jika ada)."
            );
        }

        device.addEventListener("gattserverdisconnected", () => {
            console.warn("Koneksi Printer terputus.");
            activePrinterDevice = null;
            activePrinterCharacteristic = null;
        });

        return true;
    } catch (error: unknown) {
        const err = error as { name?: string };
        if (err?.name !== "NotFoundError") {
            console.warn("Gagal menyambungkan Bluetooth:", error);
        }
        return false;
    }
}

export type PrintResult = "bluetooth" | "rawbt" | "none";

export function getPrinterDiagnostics(): string {
    if (!activePrinterDevice || !activePrinterDevice.gatt?.connected) {
        return "Belum tersambung ke printer.";
    }
    const name = activePrinterDevice.name || "Tanpa nama";
    if (!activePrinterCharacteristic) {
        return `Tersambung ke ${name}, tapi printer tidak punya jalur tulis (kemungkinan Bluetooth Classic → butuh RawBT).`;
    }
    return `Tersambung ke ${name} (karakteristik ${activePrinterCharacteristic.uuid.slice(4, 8)}).`;
}

const ESC_INIT = new Uint8Array([0x1b, 0x40]); // ESC @ — reset printer
const ESC_FEED = new Uint8Array([0x0a, 0x0a, 0x0a, 0x0a]); // 4x line feed

async function writeBytes(
    characteristic: BluetoothRemoteGATTCharacteristic,
    data: Uint8Array
): Promise<void> {
    const CHUNK = 100;
    for (let i = 0; i < data.length; i += CHUNK) {
        const slice = data.slice(i, i + CHUNK);
        if (characteristic.properties.writeWithoutResponse) {
            await characteristic.writeValueWithoutResponse(slice);
        } else {
            await characteristic.writeValue(slice);
        }
        // jeda kecil supaya buffer printer tidak overflow
        await new Promise((r) => setTimeout(r, 30));
    }
}

async function sendText(text: string): Promise<PrintResult> {
    // 1. Web Bluetooth (jika tersambung DAN karakteristik tulis tersedia)
    if (
        activePrinterDevice &&
        activePrinterDevice.gatt?.connected &&
        activePrinterCharacteristic
    ) {
        try {
            const encoder = new TextEncoder();
            const body = encoder.encode(text);
            const payload = new Uint8Array(
                ESC_INIT.length + body.length + ESC_FEED.length
            );
            payload.set(ESC_INIT, 0);
            payload.set(body, ESC_INIT.length);
            payload.set(ESC_FEED, ESC_INIT.length + body.length);

            await writeBytes(activePrinterCharacteristic, payload);
            console.log("Struk berhasil dikirim via Web Bluetooth!");
            return "bluetooth";
        } catch (error) {
            console.error("Gagal mengirim bytes ke printer:", error);
            // Lanjut ke fallback jika gagal write
        }
    }

    // 2. Fallback: RawBT Intent (Android Tablet)
    const isAndroid = /Android/i.test(navigator.userAgent);
    if (isAndroid) {
        console.log("Fallback ke RawBT Intent...");
        const rawBtUrl = `intent:${encodeURI(text)}#Intent;scheme=rawbt;package=ru.a402d.rawbtprinter;end;`;
        window.location.href = rawBtUrl;
        return "rawbt";
    }

    console.warn("Printer tidak tersedia dan bukan Android. Lewati cetak struk.");
    return "none";
}

export async function printReceipt(cart: any[], total: number) {
    let text = "=== ALKAHFI POS ===\n\n";
    cart.forEach(item => {
        text += `${item.name}\n${item.qty} x Rp ${item.price} = Rp ${item.qty * item.price}\n`;
    });
    text += "-------------------\n";
    text += `TOTAL: Rp ${total}\n\n`;
    text += "Terima Kasih\n\n\n\n";

    return sendText(text);
}

export async function printTestPage(): Promise<PrintResult> {
    const now = new Date().toLocaleString("id-ID", {
        day: "2-digit", month: "2-digit", year: "numeric",
        hour: "2-digit", minute: "2-digit",
    });
    const text = "=== TES PRINTER ===\n\n"
        + "Al-Kahfi POS\n"
        + `${now}\n`
        + "-------------------\n"
        + "Jika struk ini tercetak,\nprinter siap dipakai.\n\n\n\n";

    return sendText(text);
}
