package domain

//
type SkillListItem struct {
	ID              string             `json:"id"`
	Name            string             `json:"name"`
	Description     string             `json:"description"`
	Tags            []string           `json:"tags"`
	Categories      []string           `json:"categories,omitempty"`
	ActiveVersion   string             `json:"active_version,omitempty"`
	IsForceDelivery bool               `json:"is_force_delivery"`
	Enabled         bool               `json:"enabled"`
	Scope           SkillScope         `json:"scope"`
	Groups          []SkillGroupRef    `json:"groups,omitempty"`
}

type SkillScope struct {
	Type string `json:"type"`
	ID   string `json:"id"`
}

type SkillGroupRef struct {
	ID   string `json:"id"`
	Name string `json:"name"`
}
