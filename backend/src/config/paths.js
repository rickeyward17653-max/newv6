const path = require('path');
const APP_ROOT = process.env.APP_ROOT || '/opt/multi-panel-pro';
module.exports = {
  APP_ROOT,
  DATA_DIR: path.join(APP_ROOT,'data'),
  SITES_DIR: path.join(APP_ROOT,'sites'),
  BACKUPS_DIR: path.join(APP_ROOT,'backups'),
  RELEASES_DIR: path.join(APP_ROOT,'releases'),
  LOGS_DIR: path.join(APP_ROOT,'data','logs'),
  PUBLIC_DIR: path.join(__dirname,'..','public')
};
