"""Meridian Odds sandbox handoff.

The scored run happens away from the live race, so this little program
has a single job: place an untouched copy of the receipt file where the
collector expects to find it.  Nothing is parsed, stamped, or fetched;
the bytes that arrive are exactly the bytes that were committed.
"""

import sys
from os import environ
from pathlib import Path

RECEIPT_FILENAME = "PREDICTED.json"
FALLBACK_SOURCE = "/bot"
FALLBACK_TARGET = "/output"
TRANSFER_BLOCK = 64 * 1024
COLLECTOR_MODE = 0o644


def directory_from_setting(setting_name, fallback_value):
    """Resolve one directory setting, honouring its documented default."""
    chosen_value = environ.get(setting_name, fallback_value)
    return Path(chosen_value)


def pump_file_contents(incoming_path, outgoing_path):
    """Move a file across in blocks without altering a single byte."""
    with incoming_path.open("rb") as reader:
        with outgoing_path.open("wb") as writer:
            while True:
                chunk = reader.read(TRANSFER_BLOCK)
                if chunk == b"":
                    break
                writer.write(chunk)


def deliver_receipt():
    """Copy the receipt into the collection folder; report via exit code."""
    source_folder = directory_from_setting("MAKEFUN_BOT_DIR", FALLBACK_SOURCE)
    target_folder = directory_from_setting("MAKEFUN_OUTPUT_DIR", FALLBACK_TARGET)
    receipt_source = source_folder.joinpath(RECEIPT_FILENAME)
    receipt_target = target_folder.joinpath(RECEIPT_FILENAME)
    try:
        target_folder.mkdir(parents=True, exist_ok=True)
        pump_file_contents(receipt_source, receipt_target)
        receipt_target.chmod(COLLECTOR_MODE)
    except OSError as problem:
        sys.stderr.write(
            "meridian-odds could not deliver "
            + RECEIPT_FILENAME
            + " to "
            + str(target_folder)
            + ": "
            + str(problem)
            + "\n"
        )
        return 1
    return 0


if __name__ == "__main__":
    sys.exit(deliver_receipt())
