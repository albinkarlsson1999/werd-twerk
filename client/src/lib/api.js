export class ApiError extends Error {
  constructor(code, details = {}) {
    super(code)
    this.code = code
    this.words = details.words
  }
}

async function request(path, { method = 'GET', body } = {}) {
  let response
  let data
  try {
    response = await fetch(`/api${path}`, {
      method,
      headers: body ? { 'Content-Type': 'application/json' } : undefined,
      body: body && JSON.stringify(body),
    })
    data = await response.json()
  } catch {
    // Either there is no connection, or something other than our server answered.
    throw new ApiError('NO_CONNECTION')
  }
  if (!response.ok) throw new ApiError(data.error?.code, data.error)
  return data
}

export const fetchRules = () => request('/rules')
export const createGame = () => request('/games', { method: 'POST' })
export const joinGame = (inviteCode) =>
  request('/games/join', { method: 'POST', body: { inviteCode } })
export const fetchGame = (token) => request(`/games/${encodeURIComponent(token)}`)
export const previewMove = (token, tiles) =>
  request(`/games/${encodeURIComponent(token)}/preview`, { method: 'POST', body: { tiles } })
export const sendMove = (token, move) =>
  request(`/games/${encodeURIComponent(token)}/moves`, { method: 'POST', body: move })
