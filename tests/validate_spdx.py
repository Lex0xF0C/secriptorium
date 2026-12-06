"""Validate SPDX 3.0.1 JSON-LD samples with the official SPDX Python model (spdx-python-model).

Usage: python tests/validate_spdx.py golden-out/*.spdx3.json
Reading checks property types, value formats and enumerations against the SPDX 3.0.1 model; linking finds dangling references.
"""
import sys

from spdx_python_model import v3_0_1 as spdx3


def check(path: str) -> int:
    try:
        return _check(path)
    except Exception as e:  # the model raises on invalid values
        print(f"FAIL {path}: {type(e).__name__}: {e}")
        return 1


def _check(path: str) -> int:
    objset = spdx3.SHACLObjectSet()
    with open(path, "r", encoding="utf-8") as fp:
        spdx3.JSONLDDeserializer().read(fp, objset)
    # Property types, required values and enum/IRI formats are enforced while reading (a bad value raises).
    # After linking, any referenced element that is not in the document is reported.
    errors = []
    missing = objset.link()
    for ref in sorted(missing or []):
        errors.append(f"reference to an element that is not in the document: {ref}")
    count = sum(1 for _ in objset.foreach())
    if errors:
        print(f"FAIL {path}: {len(errors)} problem(s)")
        for e in errors:
            print("  ", e)
        return 1
    print(f"OK   {path}: {count} elements")
    return 0


if __name__ == "__main__":
    files = sys.argv[1:]
    if not files:
        print("no files given")
        sys.exit(2)
    sys.exit(max(check(f) for f in files))
