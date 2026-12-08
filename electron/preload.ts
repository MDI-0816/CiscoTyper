import { contextBridge, ipcRenderer } from 'electron';

/** Solo se exponen estas funciones a la página, con los argumentos validados antes de cruzar al proceso principal. */
const STORES = ['settings', 'history', 'commands'];
const okName = (name: unknown): name is string => typeof name === 'string' && STORES.includes(name);

contextBridge.exposeInMainWorld('api', {
  load: (name: unknown) => (okName(name) ? ipcRenderer.invoke('store:load', name) : Promise.resolve(null)),
  save: (name: unknown, data: unknown) => (okName(name) ? ipcRenderer.invoke('store:save', name, data) : Promise.resolve(false)),
  wipe: () => ipcRenderer.invoke('store:wipe'),
  saveFile: (name: unknown, text: unknown) => (typeof name === 'string' && typeof text === 'string' ? ipcRenderer.invoke('file:save', name, text) : Promise.resolve(false)),
  platform: process.platform,
  quit: () => ipcRenderer.invoke('app:quit')
});
