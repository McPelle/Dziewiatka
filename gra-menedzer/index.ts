import './src/ponowPobieranie'; // ponawianie pobierania leniwych części gry przy chwilowych błędach hostingu (2.1.7)
import { registerRootComponent } from 'expo';

import App from './App';

// registerRootComponent calls AppRegistry.registerComponent('main', () => App);
// It also ensures that whether you load the app in Expo Go or in a native build,
// the environment is set up appropriately
registerRootComponent(App);
