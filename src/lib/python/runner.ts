import type { PyodideInterface } from 'pyodide'
import type { BrowserExecution } from '../../../shared/types'

/** Enough for any answer; a program that prints forever is stopped here. */
const MAX_OUTPUT = 4_000_000

/**
 * Runs one program at a time, the way a fresh `python solution.py` would.
 * Used by the web worker, and by the tests in Node.
 */
const SETUP = `
import io, sys, time, traceback

# The C version of functools.cache uses up the browser's small stack after a few hundred
# nested calls, and that ends the interpreter. The pure Python version doesn't.
def _pure_cache():
    import _functools, importlib, types, functools
    stub = types.ModuleType("_functools")
    for name in dir(_functools):
        if not name.startswith("__") and name != "_lru_cache_wrapper":
            setattr(stub, name, getattr(_functools, name))
    sys.modules["_functools"] = stub
    try:
        importlib.reload(functools)
    finally:
        sys.modules["_functools"] = _functools
_pure_cache()

class _OutputLimit(BaseException):
    pass

class _Out(io.TextIOBase):
    def __init__(self, send):
        self._send, self._parts, self._size, self._total = send, [], 0, 0
    def writable(self):
        return True
    def write(self, text):
        if not isinstance(text, str):
            raise TypeError("write() argument must be str, not " + type(text).__name__)
        self._parts.append(text)
        self._size += len(text)
        self._total += len(text)
        if self._total > ${MAX_OUTPUT}:
            raise _OutputLimit()
        if self._size > 65536:
            self.flush()
        return len(text)
    def flush(self):
        if self._parts:
            self._send("".join(self._parts))
            self._parts, self._size = [], 0

def _bp_run(source, stdin, send):
    real = sys.stdin, sys.stdout, sys.stderr
    out = _Out(send)
    sys.setrecursionlimit(1000)
    sys.stdin, sys.stdout, sys.stderr = io.StringIO(stdin), out, io.StringIO()
    outcome, error = "ok", ""
    started = time.perf_counter()
    try:
        try:
            program = compile(source, "solution.py", "exec")
        except (SyntaxError, ValueError) as e:
            outcome, error = "compile_error", "".join(traceback.format_exception_only(type(e), e))
        else:
            started = time.perf_counter()
            exec(program, {"__name__": "__main__"})
    except SystemExit:
        pass
    except _OutputLimit:
        outcome, error = "runtime_error", "Output limit exceeded."
    except BaseException as e:
        # The first frame is this function.
        outcome, error = "runtime_error", "".join(traceback.format_exception(type(e), e, e.__traceback__.tb_next))
    took = int((time.perf_counter() - started) * 1000)
    sys.stdin, sys.stdout, sys.stderr = real
    try:
        out.flush()
    except _OutputLimit:
        pass
    return outcome, error[-20000:], took
_bp_run
`

export type Ran = Pick<BrowserExecution, 'outcome' | 'stderr' | 'runtimeMs'>

export function createRunner(python: PyodideInterface) {
  const namespace = python.runPython('{}')
  const run = python.runPython(SETUP, { globals: namespace })
  return (source: string, stdin: string, onOutput: (text: string) => void): Ran => {
    const result = run(source, stdin, onOutput)
    const [outcome, stderr, runtimeMs] = result.toJs() as [Ran['outcome'], string, number]
    result.destroy()
    return { outcome, stderr, runtimeMs }
  }
}
