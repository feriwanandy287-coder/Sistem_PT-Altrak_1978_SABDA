package middleware

import "testing"

func TestValidateInputRejectsPathTraversal(t *testing.T) {
	if ValidateInput("../../etc/passwd") {
		t.Fatal("expected path traversal input to be rejected")
	}
}

func TestValidateInputRejectsJSInjection(t *testing.T) {
	if ValidateInput("<script>alert(1)</script>") {
		t.Fatal("expected script injection input to be rejected")
	}
}

func TestValidateInputAcceptsSafeText(t *testing.T) {
	if !ValidateInput("nama pelanggan 123") {
		t.Fatal("expected safe text to be accepted")
	}
}
