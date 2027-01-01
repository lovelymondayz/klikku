package storage

import "io"

type Storage interface {
	// Upload stores data and returns the key to read it back with. The key can differ from objectName.
	Upload(bucket, objectName string, data []byte, contentType string) (string, error)
	Download(bucket, objectName string) ([]byte, error)
	Delete(bucket, objectName string) error
	Exists(bucket, objectName string) bool
	Serve(bucket, objectName string, w io.Writer) error
	GetURL(bucket, objectName string) string
}
