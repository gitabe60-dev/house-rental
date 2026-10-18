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

var allowedMimeTypes = map[string]bool{
	"image/jpeg": true,
	"image/png":  true,
	"image/webp": true,
	"image/gif":  true,
}

func SaveUploadedFile(file multipart.File, header *multipart.FileHeader) (string, int64, string, error) {
	// Validate size
	maxBytes := int64(config.App.MaxFileMB) * 1024 * 1024
	if header.Size > maxBytes {
		return "", 0, "", fmt.Errorf("file too large: max %dMB allowed", config.App.MaxFileMB)
	}

	// Read first 512 bytes to detect MIME type
	buf := make([]byte, 512)
	n, err := file.Read(buf)
	if err != nil && err != io.EOF {
		return "", 0, "", fmt.Errorf("failed to read file: %w", err)
	}
	mimeType := http.DetectContentType(buf[:n])

	if !allowedMimeTypes[mimeType] {
		return "", 0, "", fmt.Errorf("invalid file type: %s", mimeType)
	}

	// Reset file reader
	if _, err := file.Seek(0, io.SeekStart); err != nil {
		return "", 0, "", fmt.Errorf("failed to seek file: %w", err)
	}

	// Build subfolder by date
	dateFolder := time.Now().Format("2006/01")
	uploadDir := filepath.Join(config.App.UploadDir, dateFolder)
	if err := os.MkdirAll(uploadDir, 0755); err != nil {
		return "", 0, "", fmt.Errorf("failed to create upload dir: %w", err)
	}

	// Generate unique filename
	ext := filepath.Ext(header.Filename)
	if ext == "" {
		ext = extensionFromMime(mimeType)
	}
	filename := uuid.New().String() + ext
	filePath := filepath.Join(uploadDir, filename)

	// Create destination file
	dst, err := os.Create(filePath)
	if err != nil {
		return "", 0, "", fmt.Errorf("failed to create file: %w", err)
	}
	defer dst.Close()

	written, err := io.Copy(dst, file)
	if err != nil {
		return "", 0, "", fmt.Errorf("failed to save file: %w", err)
	}

	// Return relative URL path
	relativePath := strings.TrimPrefix(filePath, ".")
	return relativePath, written, mimeType, nil
}

func extensionFromMime(mime string) string {
	switch mime {
	case "image/jpeg":
		return ".jpg"
	case "image/png":
		return ".png"
	case "image/webp":
		return ".webp"
	case "image/gif":
		return ".gif"
	}
	return ".bin"
}
