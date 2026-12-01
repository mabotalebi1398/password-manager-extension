import { EncryptedVaultEnvelope } from '../types/vault';

const PBKDF2_ITERATIONS = 100000;
const KEY_LENGTH = 256;
const SALT_BYTE_LENGTH = 16;
const IV_BYTE_LENGTH = 12;

export class CryptoService {
  /**
   * تبدیل ArrayBuffer یا Uint8Array به رشته Base64 استاندارد
   */
  static bufferToBase64(buffer: ArrayBuffer | Uint8Array): string {
    const bytes = buffer instanceof Uint8Array ? buffer : new Uint8Array(buffer);
    let binary = '';
    for (let i = 0; i < bytes.byteLength; i++) {
      binary += String.fromCharCode(bytes[i]);
    }
    return btoa(binary);
  }

  /**
   * تبدیل رشته Base64 به Uint8Array
   */
  static base64ToBuffer(base64: string): Uint8Array {
    const binary = atob(base64);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) {
      bytes[i] = binary.charCodeAt(i);
    }
    return bytes;
  }

  /**
   * تولید بایت‌های تصادفی با امنیت رمزنگاری
   */
  static getRandomBytes(length: number): Uint8Array {
    const bytes = new Uint8Array(length);
    crypto.getRandomValues(bytes);
    return bytes;
  }

  /**
   * مشتق کردن کلید متقارن AES-GCM از مستر پسورد با الگوریتم PBKDF2
   */
  private static async deriveKey(password: string, salt: Uint8Array): Promise<CryptoKey> {
    const encoder = new TextEncoder();
    const passwordBuffer = encoder.encode(password);

    // وارد کردن پسورد خام به عنوان Key Material
    const baseKey = await crypto.subtle.importKey(
      'raw',
      passwordBuffer,
      'PBKDF2',
      false,
      ['deriveKey']
    );

    // مشتق‌سازی کلید AES-GCM
    return await crypto.subtle.deriveKey(
      {
        name: 'PBKDF2',
        salt: salt,
        iterations: PBKDF2_ITERATIONS,
        hash: 'SHA-256',
      },
      baseKey,
      {
        name: 'AES-GCM',
        length: KEY_LENGTH,
      },
      false,
      ['encrypt', 'decrypt']
    );
  }

  /**
   * رمزنگاری کامل محتوای متنی با استفاده از Master Password
   */
  static async encrypt(plaintext: string, password: string): Promise<EncryptedVaultEnvelope> {
    const salt = this.getRandomBytes(SALT_BYTE_LENGTH);
    const iv = this.getRandomBytes(IV_BYTE_LENGTH);

    const key = await this.deriveKey(password, salt);
    const encoder = new TextEncoder();
    const dataBuffer = encoder.encode(plaintext);

    const ciphertext = await crypto.subtle.encrypt(
      {
        name: 'AES-GCM',
        iv: iv,
      },
      key,
      dataBuffer
    );

    return {
      version: 1,
      crypto: {
        algorithm: 'AES-256-GCM',
        kdf: 'PBKDF2',
        iterations: PBKDF2_ITERATIONS,
        hash: 'SHA-256',
        salt: this.bufferToBase64(salt),
        iv: this.bufferToBase64(iv),
      },
      data: this.bufferToBase64(ciphertext),
      updatedAt: new Date().toISOString(),
    };
  }

  /**
   * رمزگشایی پاکت داده رمزنگاری شده با استفاده از Master Password
   * در صورت اشتباه بودن رمز یا آسیب‌دیدگی داده، خطا پرتاب می‌کند.
   */
  static async decrypt(envelope: EncryptedVaultEnvelope, password: string): Promise<string> {
    if (!envelope || !envelope.crypto || !envelope.data) {
      throw new Error('فرمت فایل رمزنگاری شده نامعتبر است.');
    }

    const salt = this.base64ToBuffer(envelope.crypto.salt);
    const iv = this.base64ToBuffer(envelope.crypto.iv);
    const ciphertext = this.base64ToBuffer(envelope.data);

    const key = await this.deriveKey(password, salt);

    try {
      const decryptedBuffer = await crypto.subtle.decrypt(
        {
          name: 'AES-GCM',
          iv: iv,
        },
        key,
        ciphertext
      );

      const decoder = new TextDecoder();
      return decoder.decode(decryptedBuffer);
    } catch {
      throw new Error('رمز عبور وارد شده اشتباه است یا فایل دستکاری شده است.');
    }
  }
}
