package ingest

import "testing"

func TestParse(t *testing.T) {
	body := []byte(`{"position":{"protocol":"teltonika","serverTime":"2026-11-30T15:00:01.000+00:00","fixTime":"2026-11-30T15:00:00.000+00:00","valid":true,"latitude":18.4861,"longitude":-69.9312,"speed":10,"course":90,"attributes":{"ignition":true,"sat":9}},"device":{"uniqueId":"864893045120"}}`)
	r, err := parse(body)
	if err != nil {
		t.Fatal(err)
	}
	if r.imei != "864893045120" || r.speedKmh != 18.52 || r.ignition == nil || !*r.ignition || r.time.Second() != 0 {
		t.Fatalf("bad row: %+v", r)
	}
	for _, bad := range []string{`{}`, `nope`, `{"position":{"fixTime":"2026-11-30T15:00:00Z","latitude":91},"device":{"uniqueId":"1"}}`} {
		if _, err := parse([]byte(bad)); err == nil {
			t.Fatalf("expected error for %s", bad)
		}
	}
}
