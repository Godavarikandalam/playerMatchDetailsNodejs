const express = require('express')
const path = require('path')
const {open} = require('sqlite')
const sqlite3 = require('sqlite3')

const app = express()

app.use(express.json())

const dbPath = path.join(__dirname, 'cricketMatchDetails.db')

let db = null

const initializeDBAndServer = async () => {
  try {
    db = await open({
      filename: dbPath,
      driver: sqlite3.Database,
    })
    app.listen(3000, () => {
      console.log('Server Running at http://localhost:3000/')
    })
  } catch (e) {
    console.log(`DB Error: ${e.message}`)
    process.exit(1)
  }
}

initializeDBAndServer()

app.get('/players/', async (request, response) => {
  const playersAllQuery = `SELECT * FROM player_details ORDER BY player_id`
  const players = await db.all(playersAllQuery)
  response.send(
    players.map(each => ({
      playerId: each.player_id,
      playerName: each.player_name,
    })),
  )
})

app.get('/players/:playerId/', async (request, response) => {
  const {playerId} = request.params
  const playerGetQuery = `SELECT * FROM player_details WHERE player_id=${playerId}`
  const playerById = await db.get(playerGetQuery)
  response.send({
    playerId: playerById.player_id,
    playerName: playerById.player_name,
  })
})

app.put('/players/:playerId/', async (request, response) => {
  const {playerId} = request.params
  const playerDetails = request.body
  const {playerName} = playerDetails
  const playerUpdateQuery = `UPDATE player_details SET player_name ='${playerName}' WHERE player_id=${playerId}`
  await db.run(playerUpdateQuery)
  response.send('Player Details Updated')
})

app.get('/matches/:matchId/', async (request, response) => {
  const {matchId} = request.params
  const matchGetQuery = `SELECT * FROM match_details WHERE match_id=${matchId}`
  const match = await db.get(matchGetQuery)
  response.send({
    matchId: match.match_id,
    match: match.match,
    year: match.year,
  })
})

app.get('/players/:playerId/matches', async (request, response) => {
  const {playerId} = request.params
  const playerGetMatches = `SELECT * FROM match_details NATURAL JOIN player_match_score WHERE player_id=${playerId}`
  const matches = await db.all(playerGetMatches)
  response.send(
    matches.map(each => ({
      matchId: each.match_id,
      match: each.match,
      year: each.year,
    })),
  )
})

app.get('/matches/:matchId/players', async (request, response) => {
  const {matchId} = request.params
  const matchGetPlayers = `SELECT player_details.player_id as playerId , player_details.player_name as playerName FROM player_match_score NATURAL JOIN  player_details WHERE match_id= ${matchId}`
  const players = await db.all(matchGetPlayers)
  response.send(players)
})

app.get('/players/:playerId/playerScores', async (request, response) => {
  const {playerId} = request.params
  const playerScoreQuery = `SELECT player_details.player_id as playerId, player_details.player_name as playerName ,
                            SUM(player_match_score.score) as totalScore , SUM(player_match_score.fours) as totalFours,
                            SUM(player_match_score.sixes) as totalSixes FROM 
                            player_details INNER JOIN player_match_score ON player_details.player_id = player_match_score.player_id
                            WHERE player_details.player_id=${playerId}
   `
  const playerDetails = await db.get(playerScoreQuery)
  response.send(playerDetails)
})

module.exports = app
