package domain

import "context"

type ProductEdition string

const (
	ProductEditionSaaS ProductEdition = "saas"
	ProductEditionPrivate ProductEdition = "private"
)

type ProductRegion string

const (
	ProductRegionCN ProductRegion = "cn"
	ProductRegionGlobal ProductRegion = "global"
)

type ServerConfig struct {
	Edition ProductEdition `json:"edition" enums:"saas,private" example:"saas"`
	Region ProductRegion `json:"region,omitempty" enums:"cn,global" example:"cn"`
	CurrentVersion string `json:"current_version,omitempty" example:"v1.2.3"`
	LatestVersion string `json:"latest_version,omitempty" example:"v1.2.4"`
}

type ServerConfigProvider interface {
	GetServerConfig(ctx context.Context) (ServerConfig, error)
}
