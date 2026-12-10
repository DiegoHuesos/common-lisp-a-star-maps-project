;;; One request per invocation. Treat the two input lines as data.
(declaim (special adj adjInicial coords coordsInicial va vb
                  cerrado abierto predecesor lnodo resp))
(load "./lisp/inicializa.lisp")

(let* ((origin (string-trim '(#\Space #\Tab #\Return) (read-line *standard-input* nil "")))
       (destination (string-trim '(#\Space #\Tab #\Return) (read-line *standard-input* nil "")))
       (start (find-symbol (string-upcase origin) :cl-user))
       (goal (find-symbol (string-upcase destination) :cl-user)))
  (format t "ASTAR_RESULT ")
  (cond
    ((or (not (gethash start adj)) (not (gethash goal adj)))
     (format t "UNKNOWN~%"))
    (t
     (let ((route (astar start goal)))
       (if route
           (format t "~{~A~^ ~}~%" route)
           (format t "NONE~%"))))))
