import os

from cryptography.fernet import Fernet
from django.conf import settings

def get_fernet():
    key = os.getenv("META_TOKEN_ENCRYPTION_KEY")

    if not key:
        raise ValueError("Meta token encryption key is missing.")

    return Fernet(key.encode())

def encrypt_token(token):
    if not token:
        return ""

    return get_fernet().encrypt(
        token.encode()
    ).decode()

def decrypt_token(encrypted_token):
    if not encrypted_token:
        return ""

    return get_fernet().decrypt(
        encrypted_token.encode()
    ).decode()