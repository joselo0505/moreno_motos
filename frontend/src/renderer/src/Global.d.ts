export {};

declare global {
interface Window {
    electron: {
    ipcRenderer: {
        invoke(channel: string, ...args: any[]): Promise<any>;
        // Si usas send u on, puedes agregarlos aquí abajo:
        send?(channel: string, ...args: any[]): void;
        on?(channel: string, func: (...args: any[]) => void): void;
    };
    };
}
}
