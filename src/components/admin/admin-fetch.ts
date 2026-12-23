// The two failures any admin request can meet, said in plain French instead of the
// browser's own words. Every other answer is left to the caller.
export async function adminFetch(url: string, init: RequestInit): Promise<Response> {
  const response = await fetch(url, init).catch(() => {
    throw new Error('Pas de connexion. Vérifie le réseau, puis réessaie.')
  })
  if (response.status === 401) {
    throw new Error('Ta session a expiré. Reconnecte-toi dans un autre onglet, puis réessaie ici.')
  }
  return response
}
