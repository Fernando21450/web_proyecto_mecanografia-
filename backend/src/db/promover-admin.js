import { cerrarPool, consultarUno, ejecutar } from './queries.js'


async function promover() {
  const email = (process.argv[2] ?? '').trim().toLowerCase()

  if (email === '') {
    console.error('Uso: npm run admin:promover -- email@ejemplo.com')
    process.exitCode = 1
    return
  }

  const usuario = await consultarUno(
    'SELECT id, email, username, rol FROM usuarios WHERE email = ?',
    [email],
  )

  if (!usuario) {
    console.error(`No existe ninguna cuenta con el email ${email}.`)
    process.exitCode = 1
    return
  }

  if (usuario.rol === 'admin') {
    console.log(`${usuario.username} (${usuario.email}) ya es administrador.`)
    return
  }

  await ejecutar("UPDATE usuarios SET rol = 'admin' WHERE id = ?", [usuario.id])
  console.log(`${usuario.username} (${usuario.email}) ahora es administrador.`)
}

try {
  await promover()
} catch (error) {
  console.error(`No se pudo promover la cuenta: ${error.message}`)
  process.exitCode = 1
} finally {
  await cerrarPool()
}
