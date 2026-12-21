

import time
import requests
import cloudinary.api
import cloudinary.utils

from urllib.parse import urlparse
from accounts.utils import decrypt_token


GRAPH_API_VERSION = "v27.0"
GRAPH_API_BASE = (
    f"https://graph.facebook.com/{GRAPH_API_VERSION}"
)

REQUEST_TIMEOUT = 60


class MetaPublishingError(Exception):
    pass


def get_caption(post):
    caption = (post.content or "").strip()
    hashtags = (post.hashtags or "").strip()

    if hashtags:
        caption = f"{caption}\n\n{hashtags}" if caption else hashtags

    return caption


def get_media_url(post):
    if not post.media:
        return None

    try:
        return post.media.url
    except Exception as exc:
        raise MetaPublishingError(
            "Unable to access the uploaded media URL."
        ) from exc

def get_media_info(post, media_url):
    """
    Retrieve the actual media format and resource type
    from Cloudinary instead of relying on the filename extension.
    """
    if not media_url or not post.media:
        raise MetaPublishingError("Media file is missing.")

    path_parts = urlparse(media_url).path.split("/")

    resource_type = None

    for index, part in enumerate(path_parts):
        if part in ("image", "video", "raw"):
            resource_type = part
            break

    if not resource_type:
        raise MetaPublishingError(
            "Unable to identify Cloudinary media resource type."
        )

    try:
        resource = cloudinary.api.resource(
            post.media.name,
            resource_type=resource_type
        )
    except Exception as exc:
        raise MetaPublishingError(
            "Unable to retrieve media information from Cloudinary."
        ) from exc

    media_format = (resource.get("format") or "").lower()

    if not media_format:
        raise MetaPublishingError(
            "Cloudinary did not return the media format."
        )

    return {
        "resource_type": resource_type,
        "format": media_format,
        "url": media_url,
        "public_id": post.media.name,
    }

def get_access_token(account):
    if not account.access_token:
        raise MetaPublishingError(
            "No access token found for this social account."
        )

    try:
        return decrypt_token(account.access_token)
    except Exception as exc:
        raise MetaPublishingError(
            "Unable to decrypt the social account access token."
        ) from exc


def graph_post(endpoint, data):
    url = f"{GRAPH_API_BASE}/{endpoint.lstrip('/')}"

    try:
        response = requests.post(
            url,
            data=data,
            timeout=REQUEST_TIMEOUT
        )
    except requests.RequestException as exc:
        raise MetaPublishingError(
            "Unable to connect to Meta Graph API."
        ) from exc

    try:
        result = response.json()
    except ValueError:
        raise MetaPublishingError(
            "Meta returned an invalid response."
        )

    if not response.ok or "error" in result:
        error = result.get("error", {})
        message = error.get("message", "Unknown Meta API error.")
        raise MetaPublishingError(message)

    return result


def graph_get(endpoint, params):
    url = f"{GRAPH_API_BASE}/{endpoint.lstrip('/')}"

    try:
        response = requests.get(
            url,
            params=params,
            timeout=REQUEST_TIMEOUT
        )
    except requests.RequestException as exc:
        raise MetaPublishingError(
            "Unable to connect to Meta Graph API."
        ) from exc

    try:
        result = response.json()
    except ValueError:
        raise MetaPublishingError(
            "Meta returned an invalid response."
        )

    if not response.ok or "error" in result:
        error = result.get("error", {})
        message = error.get("message", "Unknown Meta API error.")
        raise MetaPublishingError(message)

    return result


def publish_facebook(post, account):
    token = get_access_token(account)
    caption = get_caption(post)
    media_url = get_media_url(post)

    if not account.page_id:
        raise MetaPublishingError("Facebook Page ID is missing.")

    if not caption and not media_url:
        raise MetaPublishingError(
            "A caption or media file is required."
        )

    if not media_url:
        result = graph_post(
            f"{account.page_id}/feed",
            {
                "message": caption,
                "access_token": token,
            }
        )

    else:
        media = get_media_info(post, media_url)
        resource_type = media["resource_type"]
        media_format = media["format"]

        if resource_type == "image" and media_format in [
            "jpg", "jpeg", "png", "bmp", "gif", "tiff"
        ]:
            result = graph_post(
                f"{account.page_id}/photos",
                {
                    "url": media_url,
                    "caption": caption,
                    "published": "true",
                    "access_token": token,
                }
            )

        elif resource_type == "video" and media_format in [
            "mp4", "mov"
        ]:
            result = graph_post(
                f"{account.page_id}/videos",
                {
                    "file_url": media_url,
                    "description": caption,
                    "access_token": token,
                }
            )

        else:
            raise MetaPublishingError(
                f"Unsupported Facebook media: "
                f"{resource_type}/{media_format}"
            )

    external_id = result.get("id")

    if not external_id:
        raise MetaPublishingError(
            "Facebook did not return a published post ID."
        )

    return external_id

def publish_instagram(post, account):
    token = get_access_token(account)
    caption = get_caption(post)
    media_url = get_media_url(post)

    if not account.account_id:
        raise MetaPublishingError(
            "Instagram account ID is missing."
        )

    if not media_url:
        raise MetaPublishingError(
            "Instagram publishing requires an image or video."
        )

    media = get_media_info(post, media_url)

    resource_type = media["resource_type"]
    media_format = media["format"]

    is_video = resource_type == "video"

    if resource_type == "image":
        if media_format not in [
            "jpg", "jpeg", "png", "webp"
        ]:
            raise MetaPublishingError(
                f"Unsupported Instagram image format: {media_format}"
            )

        # Instagram supports JPEG images.
        # Convert PNG/WebP to JPEG through Cloudinary URL transformation.
        try:
            instagram_image_url, _ = cloudinary.utils.cloudinary_url(
                media["public_id"],
                resource_type="image",
                format="jpg",
                secure=True,
            )
        except Exception as exc:
            raise MetaPublishingError(
                "Unable to generate Instagram-compatible image URL."
            ) from exc

        container_data = {
            "image_url": instagram_image_url,
            "caption": caption,
            "access_token": token,
        }

    elif is_video and media_format in ["mp4", "mov"]:
        container_data = {
            "media_type": "REELS",
            "video_url": media_url,
            "caption": caption,
            "access_token": token,
        }

    else:
        raise MetaPublishingError(
            f"Unsupported Instagram media: "
            f"{resource_type}/{media_format}"
        )

    # Step 1: Create media container
    container = graph_post(
        f"{account.account_id}/media",
        container_data
    )

    creation_id = container.get("id")

    if not creation_id:
        raise MetaPublishingError(
            "Instagram did not return a media container ID."
        )

    # Step 2: Wait for video processing
    if is_video:
        ready = False

        for _ in range(24):
            status_data = graph_get(
                creation_id,
                {
                    "fields": "status_code",
                    "access_token": token,
                }
            )

            status_code = status_data.get("status_code")

            if status_code == "FINISHED":
                ready = True
                break

            if status_code == "ERROR":
                raise MetaPublishingError(
                    "Instagram video processing failed."
                )

            time.sleep(5)

        if not ready:
            raise MetaPublishingError(
                "Instagram video processing timed out. "
                "The container may still be processing."
            )

    # Step 3: Publish container
    result = graph_post(
        f"{account.account_id}/media_publish",
        {
            "creation_id": creation_id,
            "access_token": token,
        }
    )

    external_id = result.get("id")

    if not external_id:
        raise MetaPublishingError(
            "Instagram did not return a published media ID."
        )

    return external_id
