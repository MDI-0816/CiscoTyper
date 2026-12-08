import './styles/main.css';
import { AppController } from './controller/AppController';
import { installErrorGuard, toast } from './core/ErrorGuard';
import { StorageService } from './services/StorageService';

installErrorGuard();
StorageService.onError = msg => toast(msg);

const root = document.getElementById('app');
if (root) {
  new AppController(root).init().catch(err => {
    console.error(err);
    toast('No se pudieron cargar tus datos; se usan los valores por defecto.');
  });
}
