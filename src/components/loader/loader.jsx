import React from 'react';
import PropTypes from 'prop-types';
import styles from './loader.css';

const BOARD_WIDTH = 22;
const BOARD_HEIGHT = 14;
const START_SNAKE = [
    {x: 7, y: 7},
    {x: 6, y: 7},
    {x: 5, y: 7}
];

const makeFood = snake => {
    const freeCells = [];
    for (let y = 0; y < BOARD_HEIGHT; y++) {
        for (let x = 0; x < BOARD_WIDTH; x++) {
            if (!snake.some(part => part.x === x && part.y === y)) {
                freeCells.push({x, y});
            }
        }
    }
    return freeCells[Math.floor(Math.random() * freeCells.length)] || null;
};

class LoaderComponent extends React.Component {
    constructor (props) {
        super(props);
        this.game = {};
        this.state = {
            snake: START_SNAKE,
            food: {x: 15, y: 7},
            score: 0,
            status: 'playing'
        };
        this.resetGame = this.resetGame.bind(this);
        this.togglePause = this.togglePause.bind(this);
        this.handleKeyDown = this.handleKeyDown.bind(this);
        this.changeDirection = this.changeDirection.bind(this);
        this.resetGame();
    }

    componentDidMount () {
        window.addEventListener('keydown', this.handleKeyDown);
        this.timer = setInterval(this.tick, 135);
    }

    componentWillUnmount () {
        window.removeEventListener('keydown', this.handleKeyDown);
        clearInterval(this.timer);
    }

    resetGame () {
        const snake = START_SNAKE.map(part => ({...part}));
        this.game = {
            snake,
            food: makeFood(snake),
            direction: {x: 1, y: 0},
            nextDirection: {x: 1, y: 0},
            score: 0,
            status: 'playing'
        };
        this.setState({
            snake,
            food: this.game.food,
            score: 0,
            status: 'playing'
        });
    }

    changeDirection (direction) {
        const current = this.game.nextDirection;
        if (direction.x + current.x === 0 && direction.y + current.y === 0) return;
        this.game.nextDirection = direction;
    }

    handleKeyDown (event) {
        const key = event.key.toLowerCase();
        const directions = {
            arrowup: {x: 0, y: -1},
            w: {x: 0, y: -1},
            arrowdown: {x: 0, y: 1},
            s: {x: 0, y: 1},
            arrowleft: {x: -1, y: 0},
            a: {x: -1, y: 0},
            arrowright: {x: 1, y: 0},
            d: {x: 1, y: 0}
        };
        if (directions[key]) {
            event.preventDefault();
            this.changeDirection(directions[key]);
        } else if (key === ' ' || key === 'p') {
            event.preventDefault();
            this.togglePause();
        } else if (key === 'r') {
            this.resetGame();
        }
    }

    togglePause () {
        if (this.game.status === 'over') return;
        this.game.status = this.game.status === 'paused' ? 'playing' : 'paused';
        this.setState({status: this.game.status});
    }

    tick = () => {
        if (this.game.status !== 'playing') return;

        const direction = this.game.nextDirection;
        const snake = this.game.snake;
        const head = {
            x: snake[0].x + direction.x,
            y: snake[0].y + direction.y
        };
        const eating = this.game.food && head.x === this.game.food.x && head.y === this.game.food.y;
        const bodyToCheck = eating ? snake : snake.slice(0, -1);
        const hitWall = head.x < 0 || head.x >= BOARD_WIDTH || head.y < 0 || head.y >= BOARD_HEIGHT;
        const hitSelf = bodyToCheck.some(part => part.x === head.x && part.y === head.y);

        this.game.direction = direction;
        if (hitWall || hitSelf) {
            this.game.status = 'over';
            this.setState({status: 'over'});
            return;
        }

        const nextSnake = [head, ...snake];
        if (!eating) nextSnake.pop();
        this.game.snake = nextSnake;
        if (eating) {
            this.game.score += 1;
            this.game.food = makeFood(nextSnake);
        }
        this.setState({
            snake: nextSnake,
            food: this.game.food,
            score: this.game.score
        });
    };

    render () {
        const snakeCells = new Set(this.state.snake.map(part => part.x + ',' + part.y));
        const cells = [];
        for (let y = 0; y < BOARD_HEIGHT; y++) {
            for (let x = 0; x < BOARD_WIDTH; x++) {
                const key = x + ',' + y;
                const isHead = this.state.snake[0].x === x && this.state.snake[0].y === y;
                const isSnake = snakeCells.has(key);
                const isFood = this.state.food && this.state.food.x === x && this.state.food.y === y;
                let cellClass = styles.cell;
                if (isSnake) cellClass += ' ' + (isHead ? styles.snakeHead : styles.snakeBody);
                if (isFood) cellClass += ' ' + styles.food;
                cells.push(<div className={cellClass} key={key} />);
            }
        }

        return (
            <div className={styles.background}>
                <main className={styles.gameCard}>
                    <div className={styles.brand}>🐧 PINGWINBLOK</div>
                    <div className={styles.title}>Chwila cierpliwości…</div>
                    <div className={styles.subtitle}>W czasie ładowania możesz zagrać w Snake'a.</div>
                    <div className={styles.gameTop}>
                        <span className={styles.gameName}>SNAKE</span>
                        <span className={styles.score}>WYNIK <strong>{this.state.score}</strong></span>
                    </div>
                    <div
                        className={styles.board}
                        style={{gridTemplateColumns: 'repeat(' + BOARD_WIDTH + ', 1fr)'}}
                    >
                        {cells}
                        {this.state.status !== 'playing' ? (
                            <div className={styles.overlay}>
                                <div className={styles.overlayTitle}>
                                    {this.state.status === 'over' ? 'Koniec gry' : 'Pauza'}
                                </div>
                                <div className={styles.overlayText}>
                                    {this.state.status === 'over' ? 'Wynik: ' + this.state.score : 'Gra jest wstrzymana'}
                                </div>
                                {this.state.status === 'over' ? (
                                    <button className={styles.primaryButton} onClick={this.resetGame}>Zagraj ponownie</button>
                                ) : (
                                    <button className={styles.primaryButton} onClick={this.togglePause}>Wznów grę</button>
                                )}
                            </div>
                        ) : null}
                    </div>
                    <div className={styles.gameFooter}>
                        <span>Sterowanie: <b>← ↑ → ↓</b> lub <b>W A S D</b></span>
                        <div className={styles.actions}>
                            <button className={styles.secondaryButton} onClick={this.togglePause}>Pauza</button>
                            <button className={styles.secondaryButton} onClick={this.resetGame}>Restart</button>
                        </div>
                    </div>
                    <div className={styles.loadingHint}>Ładowanie edytora PingwinBlok…</div>
                </main>
            </div>
        );
    }
}

LoaderComponent.propTypes = {
    isFullScreen: PropTypes.bool,
    messageId: PropTypes.string
};

export default LoaderComponent;
