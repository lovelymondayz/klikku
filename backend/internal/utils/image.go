package utils

import (
	"fmt"
	"image"
	"image/color"
	"image/jpeg"
	"os"
	"os/exec"
	"path/filepath"
	"strconv"
	"strings"

	"golang.org/x/image/draw"
)

// ComposePhotos creates a final composed image from multiple photos
func ComposePhotos(photoPaths []string, layoutConfig map[string]interface{}, outputPath string) error {
	if len(photoPaths) == 0 {
		return fmt.Errorf("no photos to compose")
	}

	// Get output dimensions from layout config
	outputWidth := 1200
	outputHeight := 1800

	if w, ok := layoutConfig["output_width"].(float64); ok {
		outputWidth = int(w)
	}
	if h, ok := layoutConfig["output_height"].(float64); ok {
		outputHeight = int(h)
	}

	return composeGrid(photoPaths, outputWidth, outputHeight, outputPath)
}

// composeGrid places every photo in one column, or in two from four photos on, cropped to fill its cell.
func composeGrid(photoPaths []string, width, height int, outputPath string) error {
	// Create canvas
	canvas := image.NewRGBA(image.Rect(0, 0, width, height))
	white := color.RGBA{255, 255, 255, 255}
	draw.Draw(canvas, canvas.Bounds(), &image.Uniform{C: white}, image.Point{}, draw.Src)

	cols := 1
	if len(photoPaths) >= 4 {
		cols = 2
	}
	rows := (len(photoPaths) + cols - 1) / cols

	cellWidth := width / cols
	cellHeight := height / rows
	padding := 20

	for i, path := range photoPaths {
		img, err := decodeImage(path)
		if err != nil {
			return fmt.Errorf("photo %d: %w", i, err)
		}
		x := (i%cols)*cellWidth + padding
		y := (i/cols)*cellHeight + padding
		cell := image.Rect(x, y, x+cellWidth-2*padding, y+cellHeight-2*padding)
		draw.CatmullRom.Scale(canvas, cell, img, cropToFill(img.Bounds(), cell), draw.Src, nil)
	}

	outFile, err := os.Create(outputPath)
	if err != nil {
		return fmt.Errorf("create output: %w", err)
	}
	defer outFile.Close()

	return jpeg.Encode(outFile, canvas, &jpeg.Options{Quality: 90})
}

func decodeImage(path string) (image.Image, error) {
	file, err := os.Open(path)
	if err != nil {
		return nil, err
	}
	defer file.Close()

	img, _, err := image.Decode(file)
	return img, err
}

// cropToFill returns the largest centred part of src with the proportions of dst.
func cropToFill(src, dst image.Rectangle) image.Rectangle {
	w, h := src.Dx(), src.Dy()
	if w*dst.Dy() > h*dst.Dx() {
		w = h * dst.Dx() / dst.Dy()
	} else {
		h = w * dst.Dy() / dst.Dx()
	}
	x := src.Min.X + (src.Dx()-w)/2
	y := src.Min.Y + (src.Dy()-h)/2
	return image.Rect(x, y, x+w, y+h)
}

// ResizeImage resizes an image to the specified dimensions
func ResizeImage(inputPath, outputPath string, width, height int) error {
	cmd := exec.Command("convert", inputPath,
		"-resize", fmt.Sprintf("%dx%d!", width, height),
		outputPath,
	)
	output, err := cmd.CombinedOutput()
	if err != nil {
		return fmt.Errorf("convert failed: %v, output: %s", err, string(output))
	}
	return nil
}

// GetImageDimensions returns the width and height of an image
func GetImageDimensions(path string) (int, int, error) {
	file, err := os.Open(path)
	if err != nil {
		return 0, 0, err
	}
	defer file.Close()

	img, _, err := image.Decode(file)
	if err != nil {
		return 0, 0, err
	}

	bounds := img.Bounds()
	return bounds.Dx(), bounds.Dy(), nil
}

// GeneratePrintReadyImage creates a high-resolution version for printing
func GeneratePrintReadyImage(inputPath, outputPath string, dpi int) error {
	// Convert to CMYK and set DPI for print
	cmd := exec.Command("convert", inputPath,
		"-density", fmt.Sprintf("%d", dpi),
		"-units", "PixelsPerInch",
		"-colorspace", "sRGB",
		outputPath,
	)
	output, err := cmd.CombinedOutput()
	if err != nil {
		return fmt.Errorf("print ready failed: %v, output: %s", err, string(output))
	}
	return nil
}

// ApplyOverlay applies a transparent overlay image on top of the base image
func ApplyOverlay(basePath, overlayPath, outputPath string) error {
	cmd := exec.Command("convert", basePath, overlayPath,
		"-gravity", "center",
		"-compose", "Over",
		"-composite",
		outputPath,
	)
	output, err := cmd.CombinedOutput()
	if err != nil {
		return fmt.Errorf("overlay failed: %v, output: %s", err, string(output))
	}
	return nil
}

// CreateThumbnail creates a smaller version for web display
func CreateThumbnail(inputPath, outputPath string, maxSize int) error {
	cmd := exec.Command("convert", inputPath,
		"-resize", fmt.Sprintf("%dx%d>", maxSize, maxSize),
		"-quality", "80",
		outputPath,
	)
	output, err := cmd.CombinedOutput()
	if err != nil {
		return fmt.Errorf("thumbnail failed: %v, output: %s", err, string(output))
	}
	return nil
}

// ParseInt safely parses a string to int
func ParseInt(s string, defaultVal int) int {
	n, err := strconv.Atoi(s)
	if err != nil {
		return defaultVal
	}
	return n
}

// GetEnv gets environment variable with default
func GetEnv(key, defaultVal string) string {
	if val := os.Getenv(key); val != "" {
		return val
	}
	return defaultVal
}

// EnsureDir ensures a directory exists
func EnsureDir(path string) error {
	return os.MkdirAll(path, 0755)
}

// GetFilenameFromPath extracts filename from path
func GetFilenameFromPath(path string) string {
	return filepath.Base(path)
}

// IsImageFile checks if a file is an image based on extension
func IsImageFile(path string) bool {
	ext := strings.ToLower(filepath.Ext(path))
	return ext == ".jpg" || ext == ".jpeg" || ext == ".png" || ext == ".gif" || ext == ".webp"
}
