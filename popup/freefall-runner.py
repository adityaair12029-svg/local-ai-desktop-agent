"""Run the bundled Freefall CLI in its own interactive console."""
import os
import runpy
import sys

task = os.environ.pop("POPUP_FREEFALL_TASK")
model = os.environ.pop("POPUP_FREEFALL_MODEL")
sys.argv = [
    "freefall", "run", "--live", "--text", task,
    "--provider", "openai:" + model, "--decider", "local",
]
runpy.run_module("freefall", run_name="__main__", alter_sys=True)
