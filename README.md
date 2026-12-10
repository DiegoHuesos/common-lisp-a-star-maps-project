# Common Lisp A* Maps

A web app that finds routes between Mexican cities on a weighted graph. The route solver runs in Common Lisp, and a Node.js and Express app handles city selection and displays the result. The bundled graph contains 96 cities and 5,012 directed edges.

I built this project with Carlos Delgado, Andrés Quevedo, and Mariano Franco for Dr. Osvaldo Cairó’s Artificial Intelligence course at ITAM.

## Screenshot

![The route finder displays a route from Chihuahua to Acapulco de Juárez via Aguascalientes and Metepec](docs/screenshots/route-result.png)

## How A* finds a route

A* prioritizes candidates by `f(n) = g(n) + h(n)`. Here, `g(n)` is the total weight of the edges traveled from the origin to city `n`, and `h(n)` estimates the remaining cost to the destination.

1. Put the origin in a min-priority queue. Repeatedly take the candidate with the lowest priority.
2. For each newly visited city, record its predecessor and add candidates for its neighbors. The graph supplies the edge weights. The heuristic uses Euclidean distance between the stored latitude and longitude coordinates in degrees.
3. When the destination is reached, follow the predecessors back to the origin and reverse the result.

The heuristic uses raw coordinate degrees while the edges use the graph’s cost scale. I checked that the heuristic is consistent on the bundled graph and compared five route costs with an independent Dijkstra implementation. For example, CDMX to Monterrey had a graph cost of 902,544 in both implementations.

## How Node.js connects to Lisp

```mermaid
flowchart LR
    Input["Origin and destination"]
    Frontend["Browser UI<br/>views/index.handlebars + public/index.js"]
    Node["Node.js / Express<br/>app.js"]
    Lisp["Common Lisp subprocess<br/>route.lisp"]
    Loader["Graph loader and heuristic<br/>inicializa.lisp"]
    Graph["adj.txt<br/>Weighted city connections"]
    Coordinates["coords.txt<br/>City coordinates"]
    Solver["aestrella.txt<br/>A* solver"]
    Queue["pq.txt<br/>Min-priority queue"]
    Display["Route text and optional Google Maps view"]

    Input --> Frontend
    Frontend -->|"GET /selected_cities with origen and destino"| Node
    Node -->|"execFile + stdin: two city IDs"| Lisp
    Lisp -->|loads| Loader
    Loader -->|loads| Graph
    Loader -->|loads| Coordinates
    Loader -->|loads| Solver
    Loader -->|loads| Queue
    Solver -->|uses| Queue
    Lisp -->|"stdout: ordered route"| Node
    Node -->|"JSON array of city IDs"| Frontend
    Frontend --> Display
```

1. The browser sends the selected city IDs to Express at `GET /selected_cities`.
2. Express validates the IDs, starts a Lisp process with `execFile`, and passes the IDs as plain text over standard input.
3. Lisp loads the graph, runs A*, and prints the route to standard output. Express waits for the process to exit, applies a 10-second timeout, and returns the route as a JSON array.
4. The browser displays the latest route as text. It can also plot the route on Google Maps when a map key is configured.

Each request has its own Lisp process and input and output streams. Simultaneous searches can finish independently.

## Project structure

| Path | Purpose |
| --- | --- |
| [Project/app.js](Project/app.js) | Express routes, input validation, and Lisp process management. |
| [Project/views/](Project/views/) and [Project/public/](Project/public/) | Handlebars templates, city selectors, route display, and styling. |
| [Project/lisp/route.lisp](Project/lisp/route.lisp) | Reads two city IDs and writes the search result. |
| [Project/lisp/inicializa.lisp](Project/lisp/inicializa.lisp) | Loads the graph and defines the heuristic. |
| [Project/lisp/aestrella.txt](Project/lisp/aestrella.txt) and [Project/lisp/pq.txt](Project/lisp/pq.txt) | A* solver and min-priority queue. |
| [Project/lisp/adj.txt](Project/lisp/adj.txt) and [Project/lisp/coords.txt](Project/lisp/coords.txt) | Weighted city connections and coordinates. |

## Run locally

Install Node.js 22.23.5 or later with npm and either [SBCL](https://www.sbcl.org/) or [GNU CLISP](https://clisp.sourceforge.io/). The server defaults to SBCL, which I used to verify the full search flow in the browser.

~~~powershell
Set-Location Project
npm ci
npm start
~~~

Open [the local app](http://127.0.0.1:3000), select **CDMX** and **Monterrey**, and click **Generar ruta óptima**. The displayed route goes through **Tlalnepantla** and **Ciudad Santa Catarina**.

| Setting | When to use it |
| --- | --- |
| `LISP_RUNTIME` | Set it to `clisp` before starting Node.js to choose GNU CLISP. |
| `LISP_EXECUTABLE` | Set it to the full executable path if your Lisp runtime is outside your PATH. A common Windows SBCL path is `C:\Program Files\Steel Bank Common Lisp\sbcl.exe`. |
| `GOOGLE_MAPS_API_KEY` | Enables the optional map. See [Enable Google Maps](#enable-google-maps). |

## Enable Google Maps

The text route works without a Google Maps key.

For local prototyping, request a **Maps Demo Key** using a personal Google account. Google offers this key at no cost and without billing information. The demo key supports a limited set of features, and this app’s browser geocoding flow has yet to be verified with it. The map may load even if the route overlay does not appear. [Get a Maps Demo Key](https://developers.google.com/maps/demo-key)

For the standard setup, use a Google Cloud project with billing enabled and enable both the **Maps JavaScript API** and the **Geocoding API**. Create a browser API key in that project. If you apply website restrictions, allow `http://127.0.0.1:3000/*` for the local setup. [Google Maps API key setup](https://developers.google.com/maps/documentation/javascript/get-api-key) · [Geocoding setup](https://developers.google.com/maps/documentation/javascript/geocoding)

Either key uses the same setting. If the server is running, stop it with **Ctrl+C**. From the `Project` folder, set the key in PowerShell and start the server in the same terminal.

~~~powershell
$env:GOOGLE_MAPS_API_KEY = 'YOUR_GOOGLE_MAPS_API_KEY'
npm start
~~~

Replace the placeholder with your key, refresh [the local app](http://127.0.0.1:3000), and calculate a route. Keep the key out of committed files.
