package schema

import (
	"time"

	"entgo.io/ent"
	"entgo.io/ent/dialect/entsql"
	"entgo.io/ent/schema"
	"entgo.io/ent/schema/edge"
	"entgo.io/ent/schema/field"
	"github.com/google/uuid"
)

// AgentSoul holds a per-user system prompt ("agent soul"). A user may keep many
// souls but only one is active (is_default) at a time; the built-in soul
// (is_system) always exists and cannot be edited or deleted.
type AgentSoul struct {
	ent.Schema
}

func (AgentSoul) Annotations() []schema.Annotation {
	return []schema.Annotation{
		entsql.Table("agent_souls"),
	}
}

// Fields of the AgentSoul.
func (AgentSoul) Fields() []ent.Field {
	return []ent.Field{
		field.UUID("id", uuid.UUID{}).Unique(),
		field.UUID("user_id", uuid.UUID{}),
		field.String("name").NotEmpty(),
		field.Text("content").Default(""),
		field.Bool("is_system").Default(false),
		field.Bool("is_default").Default(false),
		field.Time("created_at").Default(time.Now),
		field.Time("updated_at").Default(time.Now).UpdateDefault(time.Now),
	}
}

// Edges of the AgentSoul.
func (AgentSoul) Edges() []ent.Edge {
	return []ent.Edge{
		edge.From("user", User.Type).Ref("agent_souls").Field("user_id").Unique().Required(),
	}
}
