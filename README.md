# A-Star_Maps
Finding the best route between cities with A* Search Method implemented in LISP, using Google Maps API and displaying the GUI in a Node WebApp.


## School Project for Artificial Intelligence Class at ITAM


## Professor:
### - Dr. Osvaldo Cairó


## Team members:
### - Diego Hernández
### - Carlos Delgado
### - Andrés Quevedo
### - Mariano Franco

## Run locally

Install Node.js with npm and either [SBCL](https://www.sbcl.org/) or [GNU CLISP](https://clisp.sourceforge.io/). Both are implementations of Common Lisp. The server selects SBCL by default.

```powershell
Set-Location Project
npm ci
npm start
```

Open [the local app](http://127.0.0.1:3000), select an origin and a destination, and click **Generar ruta óptima**. Try CDMX and Monterrey to see the route through Tlalnepantla and Ciudad Santa Catarina. The text result works without a map key. Set `GOOGLE_MAPS_API_KEY` before starting the server to enable the optional Google Maps view.

To use CLISP, set `$env:LISP_RUNTIME = 'clisp'` before running `npm start`. If the selected executable is outside your PATH, set `$env:LISP_EXECUTABLE` to its full path. For example, a default Windows SBCL installation can use `C:\Program Files\Steel Bank Common Lisp\sbcl.exe`.

## How requests stay isolated

Express starts a separate Lisp process for each route request and passes the two city IDs through that process's standard input. The Lisp program loads the city graph, computes A*, and sends the route back through standard output. Express replies when that process exits and applies a 10-second timeout. The browser displays the result for the most recent search.
