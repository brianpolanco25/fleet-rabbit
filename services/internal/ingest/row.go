package ingest

import (
	"encoding/json"
	"errors"
	"time"

	"github.com/brianpolanco25/fleet-rabbit/services/pkg/contracts"
)

type row struct {
	imei       string
	time       time.Time
	receivedAt time.Time
	lat, lon   float64
	speedKmh   float32
	course     float32
	altitude   float32
	valid      bool
	ignition   *bool
	attributes []byte
}

func parse(body []byte) (row, error) {
	var m contracts.PositionMessage
	if err := json.Unmarshal(body, &m); err != nil {
		return row{}, err
	}
	p := m.Position
	if m.Device.UniqueID == "" || p.FixTime.IsZero() {
		return row{}, errors.New("missing uniqueId or fixTime")
	}
	if p.Latitude < -90 || p.Latitude > 90 || p.Longitude < -180 || p.Longitude > 180 {
		return row{}, errors.New("coordinates out of range")
	}
	r := row{
		imei: m.Device.UniqueID, time: p.FixTime, receivedAt: p.ServerTime,
		lat: p.Latitude, lon: p.Longitude,
		speedKmh: float32(p.Speed * contracts.KnotsToKmh), course: float32(p.Course), altitude: float32(p.Altitude),
		valid: p.Valid,
	}
	if ig, ok := p.Attributes["ignition"].(bool); ok {
		r.ignition = &ig
	}
	if len(p.Attributes) > 0 {
		r.attributes, _ = json.Marshal(p.Attributes)
	}
	return r, nil
}
