"""Download optional pinned Kokoro ONNX assets. No model code is executed."""

from hashlib import sha256
from pathlib import Path

import requests

HASHES = {
    "mr-model.onnx": "9281f8616059bda80c18135a499071ed9fa9e67ea2f3cd5cf8027178c2f88a84",
    "mr-mf_asha.pt": "563090a5f61a8670f88c031cbf525bf627d56c3848431c38c3f95a29304a1937",
    "mr-config.json": "99ed14b703b54e114406a4ec608170f006ea6bbbbfa51c998e8504e38e8b2e63",
    "af_heart.bin": "d583ccff3cdca2f7fae535cb998ac07e9fcb90f09737b9a41fa2734ec44a8f0b",
    "hf_alpha.bin": "040be6a4425411cc01fda5fd06693c76bfa78572632852bc8cda9c99232ffb56",
    "model_quantized.onnx": "fbae9257e1e05ffc727e951ef9b9c98418e6d79f1c9b6b13bd59f5c9028a1478",
    "tokenizer.json": "77a02c8e164413299b4b4c403b14f8e0e1c1b727db4d46a09d6327b861060a34",
}

MODEL = "onnx-community/Kokoro-82M-v1.0-ONNX"
REV = "1939ad2a8e416c0acfeecc08a694d14ef25f2231"


def install():
    root = Path(__file__).resolve().parent / "models/voices"
    root.mkdir(exist_ok=True, parents=True)
    for key in (
        "tokenizer.json",
        "voices/af_heart.bin",
        "voices/hf_alpha.bin",
        "onnx/model_quantized.onnx",
        "mr/config.json",
        "mr/voices/mf_asha.pt",
        "mr/onnx/model.onnx",
    ):
        marathi = key.startswith("mr/")
        model, rev = (
            (
                "shreyask/bol-tts-marathi-onnx",
                "985c7c42652bc9353598cc7ea8e086512bb04643",
            )
            if marathi
            else (MODEL, REV)
        )
        key = key.removeprefix("mr/")
        path = root / (("mr-" if marathi else "") + Path(key).name)
        if (
            path.is_file()
            and sha256(path.read_bytes()).hexdigest() == HASHES[path.name]
        ):
            continue
        with requests.get(
            f"https://huggingface.co/{model}/resolve/{rev}/{key}",
            stream=True,
            timeout=100,
        ) as response:
            response.raise_for_status()
            temp = path.with_suffix(".part")
            with temp.open("wb") as f:
                for chunk in response.iter_content(1024 * 1024):
                    f.write(chunk)
            if temp.stat().st_size != int(
                response.headers.get("content-length", temp.stat().st_size)
            ):
                raise IOError("Incomplete download")
            if sha256(temp.read_bytes()).hexdigest() != HASHES[path.name]:
                raise IOError("Unexpected voice asset")
            temp.replace(path)
            print(path.name, path.stat().st_size)


if __name__ == "__main__":
    install()
