import os

from django.core.files.storage import Storage
from django.utils.deconstruct import deconstructible
from cloudinary_storage.storage import storages_per_type

@deconstructible
class PostMediaCloudinaryStorage(Storage):

    def _get_storage(self, name):
        extension = os.path.splitext(name)[1].lower()

        video_extensions = {".mp4", ".mov"}

        if extension in video_extensions:
            return storages_per_type["video"]

        return storages_per_type["image"]

    def _open(self, name, mode="rb"):
        return self._get_storage(name)._open(name, mode)

    def _save(self, name, content):
        return self._get_storage(name)._save(name, content)

    def delete(self, name):
        return self._get_storage(name).delete(name)

    def exists(self, name):
        return self._get_storage(name).exists(name)

    def url(self, name):
        return self._get_storage(name).url(name)

    def size(self, name):
        return self._get_storage(name).size(name)
