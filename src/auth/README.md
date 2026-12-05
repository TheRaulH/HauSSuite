# Usuarios y sesión de HauSSuite

Supabase Auth (correo + contraseña) y la tabla `public.profiles`. Todo HauSSuite está detrás de
`<AuthGate>` (ver `src/App.jsx`): sin sesión y cuenta activa, la suite ni se monta.

## Usarlo desde cualquier sección

```jsx
import { useAuth } from '../../auth/AuthContext'
import { useTeam } from '../../auth/TeamContext'
import Avatar from '../../auth/Avatar'

const { user, profile, isAdmin } = useAuth()   // user.id = auth.uid() en la base
const { team, byId } = useTeam()               // team: personas activas · byId: todas, por id
byId[row.created_by]?.full_name
```

## Tabla nueva con usuarios (patrón)

```sql
create table public.mi_tabla (
  id         uuid primary key default gen_random_uuid(),
  created_by uuid references public.profiles (id) on delete set null default auth.uid()
  -- … tus columnas
);
alter table public.mi_tabla enable row level security;
create policy "mi_tabla_equipo" on public.mi_tabla
  for all to authenticated
  using (public.is_active_user()) with check (public.is_active_user());
revoke all on public.mi_tabla from anon;
grant select, insert, update, delete on public.mi_tabla to authenticated;
```

- `public.is_active_user()` → hay sesión y la cuenta está activa.
- `public.is_admin()` → además es administrador (úsala para acciones solo de admin).
- Las reglas que importan (quién puede cambiar qué) van en la base —políticas o triggers, como
  `publications_assignment_guard`—, no solo en la pantalla: el navegador no es de fiar.

## Archivos

| Archivo | Para qué |
|---|---|
| `AuthContext.jsx` | Sesión, perfil y acciones (entrar, registrarse, recuperar/cambiar contraseña…) |
| `TeamContext.jsx` | Lista del equipo para mostrar y asignar personas |
| `AuthGate.jsx` | La puerta: login, recuperación, cuenta desactivada |
| `AuthPage.jsx` / `UpdatePasswordPage.jsx` | Pantallas de acceso |
| `AccountPage.jsx` / `UserMenu.jsx` | Sección "Mi cuenta" (`#/cuenta`), abierta desde el pie del menú lateral |
| `validation.js` / `authErrors.js` | Reglas de validación y errores en español |

SQL: `supabase/auth_usuarios.sql`.
