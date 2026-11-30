// Package contracts holds the only types services share: queue message shapes.
package contracts

import "time"

// Exchange and routing keys published by the GPS gateway (Traccar forward.*).
const (
	ExchangeGPS      = "gps"
	RoutingPositions = "positions"
	RoutingGPSEvents = "events"
	KnotsToKmh       = 1.852
)

// PositionMessage is Traccar's PositionData JSON. A future in-house decoder must emit the same shape.
type PositionMessage struct {
	Position Position `json:"position"`
	Device   Device   `json:"device"`
}

type Position struct {
	Protocol   string         `json:"protocol"`
	ServerTime time.Time      `json:"serverTime"`
	FixTime    time.Time      `json:"fixTime"`
	Valid      bool           `json:"valid"`
	Latitude   float64        `json:"latitude"`
	Longitude  float64        `json:"longitude"`
	Altitude   float64        `json:"altitude"`
	Speed      float64        `json:"speed"` // knots
	Course     float64        `json:"course"`
	Attributes map[string]any `json:"attributes"`
}

type Device struct {
	UniqueID string `json:"uniqueId"` // IMEI
}
