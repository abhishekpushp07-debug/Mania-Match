import { networkInterfaces } from 'node:os';
import { createGameServer } from '../server.mjs';

const port=Number(process.env.PORT || 3000);
const server=createGameServer();
server.on('error', e=>{
  console.error(e.code==='EADDRINUSE' ? 'Port in use. Close the previous BollyPop server or change PORT.' : e.message);
  process.exitCode=1;
});
server.listen(port,process.env.HOST || '0.0.0.0',()=>{
  const port=server.address().port;
  console.log('\nBollyPop is running. Keep this window open while playing.');
  console.log('For this computer, open http://localhost:'+port+'/');
  console.log('For phones on the same trusted Wi-Fi, open the same link on both phones.');
  for(const connections of Object.values(networkInterfaces())) {
    for(const {address,family,internal} of connections) {
      if(family==='IPv4' && !internal && /^(10\.|172\.(1[6-9]|2\d|3[01])\.|192\.168\.)/.test(address)){
        console.log('  http://'+address+':'+port+'/#friends');
      }
    }
  }
  console.log('Use Challenge a friend and share one code. Press Ctrl+C here to stop.\n');
});
