import importlib
import sys

print(sys.executable)
for mod in ['app', 'app.services.evaluation_service', 'sentence_transformers']:
    try:
        module = importlib.import_module(mod)
        print(mod, 'OK', getattr(module, '__file__', None))
    except Exception as exc:
        print(mod, 'FAIL', repr(exc))
