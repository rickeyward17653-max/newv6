const fs=require('fs'); const path=require('path'); const {sh}=require('../utils/shell');
function dockerfile(runtime, appPort='8080'){
 if(runtime==='static') return `FROM nginx:alpine\nCOPY . /usr/share/nginx/html\nEXPOSE 80\n`;
 if(runtime==='laravel') return `FROM php:8.2-apache\nRUN apt-get update && apt-get install -y git unzip libzip-dev libpng-dev libonig-dev default-mysql-client && docker-php-ext-install pdo_mysql mbstring zip && a2enmod rewrite\nCOPY . /var/www/html\nWORKDIR /var/www/html\nRUN chown -R www-data:www-data /var/www/html || true\nEXPOSE 80\n`;
 return `FROM node:20-alpine\nWORKDIR /app\nCOPY package*.json ./\nRUN npm install --omit=dev || npm install\nCOPY . .\nRUN npm run build --if-present\nENV HOST=0.0.0.0\nENV PORT=${appPort}\nEXPOSE ${appPort}\nCMD npm start || node server.js || npx serve -s dist -l ${appPort}\n`;
}
async function buildAndRun({site, sourceDir, runtime, port, env={}, logger}){
 const df=path.join(sourceDir,'Dockerfile.mpp'); if(!fs.existsSync(path.join(sourceDir,'Dockerfile'))) fs.writeFileSync(df,dockerfile(runtime));
 const image=`mpp-${site}:latest`; const container=`mpp-${site}`;
 logger&&logger(`docker build image ${image}`);
 let r=await sh(`cd ${JSON.stringify(sourceDir)} && docker build -t ${image} -f ${fs.existsSync(path.join(sourceDir,'Dockerfile'))?'Dockerfile':'Dockerfile.mpp'} .`,{onData:logger}); if(!r.ok) throw new Error('Docker build failed '+r.err);
 await sh(`docker rm -f ${container} >/dev/null 2>&1 || true`);
 const envArgs=Object.entries(env).map(([k,v])=>`-e ${k}=${JSON.stringify(String(v))}`).join(' ');
 const targetPort=runtime==='static'||runtime==='laravel'?80:8080;
 logger&&logger(`docker run container ${container} on 127.0.0.1:${port}`);
 r=await sh(`docker run -d --restart unless-stopped --name ${container} ${envArgs} -p 127.0.0.1:${port}:${targetPort} ${image}`,{onData:logger}); if(!r.ok) throw new Error('Docker run failed '+r.err);
 return {image,containerName:container,port};
}
module.exports={buildAndRun};
