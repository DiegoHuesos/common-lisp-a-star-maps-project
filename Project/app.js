//npm install --save express body-parser express-handlebars nodemailer

const express = require('express');
const bodyParser  = require('body-parser');
const exphbs = require('express-handlebars');
const path = require('path');
const { execFile } = require('child_process');

const runtime = process.env.LISP_RUNTIME || 'sbcl';
const args = {
    sbcl: ['--script', './lisp/route.lisp'],
    clisp: ['-q', '-norc', './lisp/route.lisp'],
};
if (!Object.prototype.hasOwnProperty.call(args, runtime)) {
    throw new Error('LISP_RUNTIME must be sbcl or clisp');
}
const executable = process.env.LISP_EXECUTABLE || runtime;
const cityId = /^[A-Za-z][A-Za-z0-9_]{0,79}$/;
//const nodemailer = require('nodemailer');

const app = express();

//View engine setup
app.engine('handlebars', exphbs());
app.set('view engine', 'handlebars');
app.set('views', __dirname + '/views');

//Static Folder
app.use('', express.static(path.join(__dirname, 'public')));

//Body Parser Middleware
app.use(bodyParser.urlencoded({ extended: false}));
app.use(bodyParser.json());

app.get('/', (req, res)=> {
    res.render('index', {
        layout: false,
        mapsKey: encodeURIComponent(process.env.GOOGLE_MAPS_API_KEY || ''),
    });
});
  
app.get('/about', (req, res)=> {
    res.render('about', {layout: false});
});

app.get('/about_us', (req, res)=> {
    res.render('about_us', {layout: false});
});

app.get('/selected_cities', (req, res) => {
    const { origen, destino } = req.query;
    if (typeof origen !== 'string' || typeof destino !== 'string' ||
        !cityId.test(origen) || !cityId.test(destino)) {
        return res.status(400).json({ error: 'Selecciona dos ciudades válidas.' });
    }

    const child = execFile(executable, args[runtime], {
        cwd: __dirname,
        timeout: 10000,
        maxBuffer: 256 * 1024,
        windowsHide: true,
    }, (error, stdout) => {
        if (error) {
            console.error('Lisp route calculation failed:', error.code || error.signal);
            return res.status(503).json({ error: 'No se pudo ejecutar el motor de rutas.' });
        }

        const lines = stdout.trim().split(/\r?\n/);
        const result = lines.find(line => line.startsWith('ASTAR_RESULT '));
        if (result === 'ASTAR_RESULT UNKNOWN') {
            return res.status(400).json({ error: 'La ciudad no está en el mapa de rutas.' });
        }
        if (result === 'ASTAR_RESULT NONE') {
            return res.status(404).json({ error: 'No se encontró una ruta.' });
        }
        const route = result && result.slice('ASTAR_RESULT '.length).split(' ');
        if (!route || !route.every(city => cityId.test(city)) ||
            route[0] !== origen.toUpperCase() || route[route.length - 1] !== destino.toUpperCase()) {
            return res.status(502).json({ error: 'El motor devolvió una ruta inválida.' });
        }
        res.json(route);
    });

    // The child callback handles process failures, including a closed pipe.
    child.stdin.on('error', () => {});
    child.stdin.end(origen + '\n' + destino + '\n');
});

const port = Number(process.env.PORT ?? 3000);
const host = process.env.HOST || '127.0.0.1';
const server = app.listen(port, host, () => {
    console.log('Server started at http://' + host + ':' + server.address().port);
});
