package domain

//
type PluginListItem struct {
	ID              string     `json:"id"`
	Name            string     `json:"name"`
	Description     string     `json:"description"`
	Entry           string     `json:"entry"`
	ActiveVersion   string     `json:"active_version,omitempty"`
	IsForceDelivery bool       `json:"is_force_delivery"`
	Enabled         bool       `json:"enabled"`
	Scope           SkillScope `json:"scope"`
}
