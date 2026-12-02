package utils

import (
	"fmt"
	"house-rental/config"
	"io"
	"mime/multipart"
	"net/http"
	"os"
	"path/filepath"
	"strings"
	"time"

	"github.com/google/uuid"
)

// Accept ALL common image formats
var allowedMimeTypes = map[string]bool{
	"image/jpeg":    true,
	"image/jpg":     true,
	"image/png":     true,
	"image/gif":     true,
	"image/webp":    true,
	"image/bmp":     true,
	"image/tiff":    true,
	"image/svg+xml": true,
	"image/x-icon":  true,
	"image/heic":    true,
	"image/heif":    true,
	// Also allow if browser misdetects as octet-stream
	"application/octet-stream": true,
}

// extensionAllowed — accept by file extension as fallback
var allowedExtensions = map[string]bool{
	".jpg": true, ".jpeg": true, ".png": true, ".gif": true,
	".webp": true, ".bmp": true, ".tiff": true, ".tif": true,
	".svg": true, ".ico": true, ".heic": true, ".heif": true,
	".avif": true,
}

func SaveUploadedFile(file multipart.File, header *multipart.FileHeader) (string, int64, string, error) {
	// Validate size
	maxBytes := int64(config.App.MaxFileMB) * 1024 * 1024
	if header.Size > maxBytes {
		return "", 0, "", fmt.Errorf("file too large: max %dMB allowed", config.App.MaxFileMB)
	}

	// Check extension first (most reliable for images)
	ext := strings.ToLower(filepath.Ext(header.Filename))
	if ext == "" {
		ext = ".jpg"
	}
	if !allowedExtensions[ext] {
		// Try detecting by MIME
		buf := make([]byte, 512)
		n, _ := file.Read(buf)
		mimeType := http.DetectContentType(buf[:n])
		if _, err := file.Seek(0, io.SeekStart); err != nil {
			return "", 0, "", fmt.Errorf("failed to seek: %w", err)
		}
		if !allowedMimeTypes[mimeType] {
			return "", 0, "", fmt.Errorf("unsupported file type. Please upload an image (JPG, PNG, WEBP, GIF, BMP, etc.)")
		}
	}

	// Reset to beginning
	if _, err := file.Seek(0, io.SeekStart); err != nil {
		return "", 0, "", fmt.Errorf("failed to seek: %w", err)
	}

	// Detect MIME type
	buf512 := make([]byte, 512)
	n, _ := file.Read(buf512)
	mimeType := http.DetectContentType(buf512[:n])
	if _, err := file.Seek(0, io.SeekStart); err != nil {
		return "", 0, "", fmt.Errorf("failed to seek: %w", err)
	}

	// Build upload directory by year/month
	dateFolder := time.Now().Format("2006/01")
	uploadDir  := filepath.Join(config.App.UploadDir, dateFolder)
	if err := os.MkdirAll(uploadDir, 0755); err != nil {
		return "", 0, "", fmt.Errorf("failed to create upload dir: %w", err)
	}

	// Generate unique filename preserving original extension
	filename := uuid.New().String() + ext
	filePath  := filepath.Join(uploadDir, filename)

	// Write file
	dst, err := os.Create(filePath)
	if err != nil {
		return "", 0, "", fmt.Errorf("failed to create file: %w", err)
	}
	defer dst.Close()

	written, err := io.Copy(dst, file)
	if err != nil {
		return "", 0, "", fmt.Errorf("failed to save file: %w", err)
	}

	// Return URL path relative to uploads dir
	relativePath := "/" + strings.TrimPrefix(filepath.ToSlash(filePath), ".")
	return relativePath, written, mimeType, nil
}
