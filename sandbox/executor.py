"""
Nexus-DS v2.0 — Sandbox Executor
Isolated script runner for agent-generated code.
Accepts code via stdin, executes it, and returns structured JSON results.
"""
import sys, json, io, time, traceback, signal

# Timeout handler
def timeout_handler(signum, frame):
    raise TimeoutError("Execution timed out")

def main():
    # Read code from stdin
    code = sys.stdin.read()
    if not code.strip():
        print(json.dumps({"error": "No code provided", "exit_code": 1}))
        sys.exit(1)

    start_time = time.time()
    stdout_capture = io.StringIO()
    stderr_capture = io.StringIO()

    try:
        # Set timeout (default 120s)
        try:
            signal.signal(signal.SIGALRM, timeout_handler)
            signal.alarm(120)
        except (AttributeError, ValueError):
            pass  # SIGALRM not available on Windows

        # Redirect stdout
        old_stdout = sys.stdout
        old_stderr = sys.stderr
        sys.stdout = stdout_capture
        sys.stderr = stderr_capture

        # Execute the code
        exec_globals = {
            "__builtins__": __builtins__,
            "__name__": "__main__",
        }
        exec(code, exec_globals)

        # Restore stdout
        sys.stdout = old_stdout
        sys.stderr = old_stderr

        elapsed_ms = int((time.time() - start_time) * 1000)
        result = {
            "stdout": stdout_capture.getvalue(),
            "stderr": stderr_capture.getvalue(),
            "exit_code": 0,
            "execution_time_ms": elapsed_ms,
        }
        print(json.dumps(result))

    except Exception as e:
        sys.stdout = sys.__stdout__
        sys.stderr = sys.__stderr__
        elapsed_ms = int((time.time() - start_time) * 1000)
        result = {
            "stdout": stdout_capture.getvalue(),
            "stderr": f"{type(e).__name__}: {e}\n{traceback.format_exc()}",
            "exit_code": 1,
            "execution_time_ms": elapsed_ms,
        }
        print(json.dumps(result))
        sys.exit(1)

if __name__ == "__main__":
    main()
