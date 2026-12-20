import os
import uuid
from unittest.mock import MagicMock, patch

import httpx

from school.provider import BASE, MODEL


def check_provider(admin, t, s):
    url = "/api/provider"
    body = {
        "language": "English",
        "prompt": "An original cat explains the motion of a ball.",
        "duration": 5,
        "estimate": 87,
    }
    config = dict(
        VIDYA_HF_ENABLE="1",
        VIDYA_HF_KEY="testing:only",
        VIDYA_HF_RATE_1E4="1735",
        VIDYA_HF_CAP_CENTS="174",
        VIDYA_HF_MEDIA_HOST="media.example.org",
    )
    approval = {"action": "approve", "confirmed_cents": 87}
    with (
        patch.dict(os.environ, config),
        patch("school.provider.httpx.request") as send,
        patch("school.provider.httpx.stream") as download,
    ):
        os.environ["VIDYA_HF_ENABLE"] = "0"
        assert t.post(url, json=body).status_code == 409
        os.environ["VIDYA_HF_ENABLE"] = "1"
        assert s.get(url).status_code == 403
        assert s.post(url, json=body).status_code == 403
        first = t.post(url, json=body)
        assert first.is_success, first.text
        root = url + "/" + str(first.json()["id"])
        assert t.post(url, json=body).status_code == 409
        assert t.put(root, json=approval).status_code == 403
        assert (
            admin.put(root, json={**approval, "confirmed_cents": 1}).status_code == 409
        )
        send.assert_not_called()
        remote = str(uuid.uuid4())
        send.return_value.json.return_value = {"request_id": remote, "status": "queued"}
        assert admin.put(root, json=approval).json()["state"] == "queued"
        assert send.call_args.args == ("POST", BASE + "/" + MODEL)
        assert send.call_args.kwargs["json"]["aspect_ratio"] == "9:16"
        assert admin.put(root, json=approval).status_code == 409
        assert s.post(root + "/refresh", json={}).status_code == 404
        send.assert_called_once()
        result = {
            "status": "completed",
            "video": {"url": "https://not-allowed.example.org/file.mp4"},
        }
        send.return_value.json.return_value = result
        assert t.post(root + "/refresh", json={}).json()["state"] == "completed"
        assert send.call_args.args == ("GET", BASE + "/requests/" + remote + "/status")
        assert t.get(root + "/clip").status_code == 409
        download.assert_not_called()
        result["video"]["url"] = "https://media.example.org/test.mp4"
        response = MagicMock()
        response.iter_bytes.return_value = [b"0000ftypTEST"]
        download.return_value.__enter__.return_value = response
        assert t.get(root + "/clip").content == b"0000ftypTEST"
        assert "headers" not in download.call_args.kwargs
        second = t.post(
            url, json={**body, "prompt": "A cat teaches how a circuit works."}
        ).json()["id"]
        send.side_effect = httpx.ReadTimeout("Unknown")
        assert admin.put(f"{url}/{second}", json=approval).json()["state"] == "unknown"
        assert admin.put(f"{url}/{second}", json=approval).status_code == 409
        third = t.post(
            url, json={**body, "prompt": "A cat explains evaporation."}
        ).json()["id"]
        assert admin.put(f"{url}/{third}", json=approval).status_code == 409
        assert admin.get(url).json()["held"] == 174
        assert (
            len([call for call in send.call_args_list if call.args[0] == "POST"]) == 2
        )
        assert "testing:only" not in admin.get(url).text
