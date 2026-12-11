# Common Lisp A* Maps

A web app that finds routes between Mexican cities on a weighted graph. The route solver runs in Common Lisp, and a Node.js and Express app handles city selection and displays the result. The bundled graph contains 96 cities and 5,012 directed edges.

I built this project with Carlos Delgado, Andrés Quevedo, and Mariano Franco for Dr. Osvaldo Cairó’s Artificial Intelligence course at ITAM.

## Screenshots

**Map enabled**. The route from Chihuahua to Acapulco de Juárez passes through Aguascalientes and Metepec. The numbered markers show the order of the stops.

![Google Maps displaying the four stops from Chihuahua to Acapulco de Juárez](docs/screenshots/route-map.png)

**Text-only view**. The same route is available below the city selectors when the map is disabled.

![The route finder displays a route from Chihuahua to Acapulco de Juárez via Aguascalientes and Metepec](docs/screenshots/route-result.png)

## Run locally

Install Node.js 22.23.5 or later with npm and either [SBCL](https://www.sbcl.org/) or [GNU CLISP](https://clisp.sourceforge.io/). SBCL is the default and was used to verify the full search flow in the browser.

~~~powershell
Set-Location Project
npm ci
npm start
~~~

Open [the local app](http://127.0.0.1:3000), select **CDMX** and **Monterrey**, and click **Generar ruta óptima**. The displayed route goes through **Tlalnepantla** and **Ciudad Santa Catarina**.

On Windows, after running `npm ci` in `Project`, you can also run [`run.bat`](run.bat) from the repository root or call it by its full path from any folder. It starts the server in the current terminal with the Node.js and npm on your PATH. Set any optional variables in that terminal before launching. Press **Ctrl+C** to stop the server.

| Setting | When to use it |
| --- | --- |
| `LISP_RUNTIME` | Set it to `clisp` before starting Node.js to choose GNU CLISP. |
| `LISP_EXECUTABLE` | Set it to the full executable path if your Lisp runtime is outside your PATH. A common Windows SBCL path is `C:\Program Files\Steel Bank Common Lisp\sbcl.exe`. |
| `GOOGLE_MAPS_API_KEY` | Enables the optional map. See [Enable Google Maps](#enable-google-maps). |

### Enable Google Maps

With `GOOGLE_MAPS_API_KEY` set at startup and the Maps JavaScript API loaded successfully, the page shows the base map. A successful search then adds numbered markers and a line connecting the route’s cities. Without a key, the page omits the map and shows the route as text. The text result also remains available if Google Maps fails to load.

For local prototyping, request a **Maps Demo Key** using a personal Google account. Google offers this key at no cost and without billing information. [Get a Maps Demo Key](https://developers.google.com/maps/demo-key)

For the standard setup, use a Google Cloud project with billing enabled and enable the **Maps JavaScript API**. Create a browser API key in that project. If you apply website restrictions, allow `http://127.0.0.1:3000/*` for the local setup. [Google Maps API key setup](https://developers.google.com/maps/documentation/javascript/get-api-key)

The app draws the A* result using the coordinates bundled with the frontend. The line connects cities in route order and represents graph edges. It requires only the base map, with no Geocoding or Directions API calls.

Either key uses the same setting. If the server is running, stop it with **Ctrl+C**. From the `Project` folder, set the key in PowerShell and start the server in the same terminal.

~~~powershell
$env:GOOGLE_MAPS_API_KEY = 'YOUR_GOOGLE_MAPS_API_KEY'
npm start
~~~

Replace the placeholder with your key, refresh [the local app](http://127.0.0.1:3000), and calculate a route. Keep the key out of committed files.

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

Express validates the city IDs and starts one Lisp process per search with `execFile`. The process reads two lines from standard input (`stdin`) and writes the ordered route to standard output (`stdout`). Express waits for the child to exit, enforces a 10-second timeout, and returns the route as JSON. The browser displays the latest search result.

### Why I chose this approach

When I built this for class, I hadn't yet found a way to connect Node.js and Common Lisp directly and didn't know what Lisp web frameworks were available. Files gave me a simple first integration I could inspect while debugging. Node.js wrote each search to a shared `query.txt`, launched Lisp, waited one second, and read `resp.txt`. It worked for a single successful search, but overlapping requests could overwrite each other’s files, and a slow or failed search could leave a previous result in place.

Switching to `stdin` and `stdout` kept the integration small and let me practice launching a program written in another language, exchanging data through standard streams, and handling process completion, failures, and timeouts. Each child process has its own streams, so searches can run independently. The graph and solver still load from disk as bundled project files.

The current design is a reasonable fit for a small coursework demo. Each search still pays the cost of starting Lisp and reloading the graph. With frequent requests, a long-running Lisp worker could load the graph once and exchange messages with Node.js over a pipe. Concurrent requests on a shared connection would need request IDs to match replies. Another option is to expose the solver through a Lisp HTTP server such as Hunchentoot and have Express call it with JSON. Both options can amortize startup and graph-loading costs, with additional work to manage the service and concurrent requests. I haven't benchmarked those alternatives. [Hunchentoot](https://edicl.github.io/hunchentoot/)

## Project structure

| Path | Purpose |
| --- | --- |
| [Project/app.js](Project/app.js) | Express routes, input validation, and Lisp process management. |
| [Project/views/](Project/views/) and [Project/public/](Project/public/) | Handlebars templates, city selectors, route display, and styling. |
| [Project/lisp/route.lisp](Project/lisp/route.lisp) | Reads two city IDs and writes the search result. |
| [Project/lisp/inicializa.lisp](Project/lisp/inicializa.lisp) | Loads the graph and defines the heuristic. |
| [Project/lisp/aestrella.txt](Project/lisp/aestrella.txt) and [Project/lisp/pq.txt](Project/lisp/pq.txt) | A* solver and min-priority queue. |
| [Project/lisp/adj.txt](Project/lisp/adj.txt) and [Project/lisp/coords.txt](Project/lisp/coords.txt) | Weighted city connections and coordinates. |
