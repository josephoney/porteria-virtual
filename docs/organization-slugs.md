# Slugs y rutas de organización

## Qué es un slug

Es el identificador legible y único de una organización o comunidad. Se usa en
URLs y búsquedas; no es un mecanismo de autenticación.

- Organización: `administradora-demo`
- Comunidad: `torre-norte`

Formato: minúsculas, números y guiones, 3–60 caracteres, sin palabras reservadas.

## Quién edita qué

| Campo | Quién |
|---|---|
| Nombre de la organización | `org_admin` y superadmin |
| Slug de la organización | **solo superadmin** |
| Nombre/slug de la comunidad | `org_admin` y superadmin |

El `org_admin` ve el slug como dato estable; el superadmin lo puede corregir desde
la consola de plataforma.

## Cómo se aplica hoy

- La ruta pública actual es **por comunidad**: `/c/:communitySlug`.
- El slug de la organización es un identificador interno; no cambia el login ni
  la ruta pública de las comunidades.
- La autenticación sigue siendo por cuenta (correo/contraseña) y membresía. El
  slug no da un tipo de auth distinto: solo resuelve contexto/marca.

## Si queremos una ruta por organización

No hace falta un DNS por organización. Hay dos modelos:

### Ruta por path

```
https://app.porteria.com/c/:orgSlug/:communitySlug
```

- Un solo dominio.
- Sin cambios de DNS por organización.
- El servidor resuelve organización → comunidad.
- Es la opción más simple y compatible con la ruta actual.

### Subdominio por organización

```
https://administradora-demo.porteria.com
```

- Se configura **una vez** un DNS comodín: `*.porteria.com`.
- Certificado TLS comodín (`*.porteria.com`).
- No se crea un registro DNS por cada organización.
- Requiere middleware que lea el `Host` y resuelva el slug.

## Proceso al crear una organización

1. El superadmin escribe el nombre; el sistema propone un slug.
2. Puede ajustarlo antes de guardar.
3. Se valida formato y unicidad.
4. Se guarda la organización con su slug.
5. Si se usa ruta por organización, el slug queda disponible al instante; no hay
   propagación de DNS porque es path-based.

## Proceso al cambiar el slug

1. El superadmin edita el slug en la consola.
2. Se valida formato y unicidad (400/409 si falla).
3. Se guarda el nuevo valor y se audita.
4. Si el slug anterior estaba en una URL pública, conviene guardar un **alias** o
   redirección 301 para no romper enlaces. Hoy las rutas públicas usan el slug de
   la comunidad, así que cambiar el de la organización no rompe esos enlaces.

## DNS

- **Path-based:** no se toca DNS.
- **Subdominio:** un comodín una vez; no por organización.
- **Dominio propio por organización:** ahí sí se agrega un CNAME por cliente y se
  gestiona su certificado; es el único caso con cambios de DNS por organización.
