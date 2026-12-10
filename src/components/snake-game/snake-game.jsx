import React from 'react';
import PropTypes from 'prop-types';
import styles from './snake-game.css';

const WIDTH = 22;
const HEIGHT = 14;
const START = [{x: 7, y: 7}, {x: 6, y: 7}, {x: 5, y: 7}];

const createFood = snake => {
    const free = [];
    for (let y = 0; y < HEIGHT; y++) {
        for (let x = 0; x < WIDTH; x++) {
            if (!snake.some(part => part.x === x && part.y === y)) free.push({x, y});
        }
    }
    return free.length ? free[Math.floor(Math.random() * free.length)] : null;
};

class SnakeGame extends React.Component {
    constructor (props) {
        super(props);
        const snake = START.map(part => ({...part}));
        this.game = {
            snake,
            food: {x: 15, y: 7},
            direction: {x: 1, y: 0},
            nextDirection: {x: 1, y: 0},
            score: 0,
            status: 'playing'
        };
        this.state = {snake, food: this.game.food, score: 0, status: 'playing'};
        this.tick = this.tick.bind(this);
        this.handleKeyDown = this.handleKeyDown.bind(this);
        this.reset = this.reset.bind(this);
        this.togglePause = this.togglePause.bind(this);
    }

    componentDidMount () {
        window.addEventListener('keydown', this.handleKeyDown);
        this.timer = setInterval(this.tick, 125);
    }

    componentWillUnmount () {
        window.removeEventListener('keydown', this.handleKeyDown);
        clearInterval(this.timer);
    }

    handleKeyDown (event) {
        if (!this.props.isOpen) return;
        const key = event.key.toLowerCase();
        if (key === 'escape') {
            this.props.onClose();
            return;
        }
        const directions = {
            arrowup: {x: 0, y: -1}, w: {x: 0, y: -1},
            arrowdown: {x: 0, y: 1}, s: {x: 0, y: 1},
            arrowleft: {x: -1, y: 0}, a: {x: -1, y: 0},
            arrowright: {x: 1, y: 0}, d: {x: 1, y: 0}
        };
        if (directions[key]) {
            event.preventDefault();
            event.stopPropagation();
            const direction = directions[key];
            const current = this.game.nextDirection;
            if (direction.x + current.x !== 0 || direction.y + current.y !== 0) {
                this.game.nextDirection = direction;
            }
        } else if (key === ' ' || key === 'p') {
            event.preventDefault();
            this.togglePause();
        } else if (key === 'r') {
            this.reset();
        }
    }

    reset () {
        const snake = START.map(part => ({...part}));
        this.game = {
            snake,
            food: createFood(snake),
            direction: {x: 1, y: 0},
            nextDirection: {x: 1, y: 0},
            score: 0,
            status: 'playing'
        };
        this.setState({snake, food: this.game.food, score: 0, status: 'playing'});
    }

    togglePause () {
        if (this.game.status === 'over') return;
        this.game.status = this.game.status === 'paused' ? 'playing' : 'paused';
        this.setState({status: this.game.status});
    }

    tick () {
        if (!this.props.isOpen || this.game.status !== 'playing') return;
        const direction = this.game.nextDirection;
        const snake = this.game.snake;
        const head = {x: snake[0].x + direction.x, y: snake[0].y + direction.y};
        const eating = this.game.food && head.x === this.game.food.x && head.y === this.game.food.y;
        const body = eating ? snake : snake.slice(0, -1);
        const wall = head.x < 0 || head.x >= WIDTH || head.y < 0 || head.y >= HEIGHT;
        const self = body.some(part => part.x === head.x && part.y === head.y);
        this.game.direction = direction;
        if (wall || self) {
            this.game.status = 'over';
            this.setState({status: 'over'});
            return;
        }
        const nextSnake = [head, ...snake];
        if (!eating) nextSnake.pop();
        this.game.snake = nextSnake;
        if (eating) {
            this.game.score += 1;
            this.game.food = createFood(nextSnake);
        }
        this.setState({snake: nextSnake, food: this.game.food, score: this.game.score});
    }

    render () {
        if (!this.props.isOpen) return null;
        const snakeCells = new Set(this.state.snake.map(part => part.x + ',' + part.y));
        const cells = [];
        for (let y = 0; y < HEIGHT; y++) {
            for (let x = 0; x < WIDTH; x++) {
                const key = x + ',' + y;
                const head = this.state.snake[0].x === x && this.state.snake[0].y === y;
                const snake = snakeCells.has(key);
                const food = this.state.food && this.state.food.x === x && this.state.food.y === y;
                let cellClass = styles.cell;
                if (snake) cellClass += ' ' + (head ? styles.snakeHead : styles.snakeBody);
                if (food) cellClass += ' ' + styles.food;
                cells.push(<div className={cellClass} key={key} />);
            }
        }
        return (
            <div className={styles.backdrop} onMouseDown={this.props.onClose}>
                <section
                    aria-label="Gra Snake"
                    aria-modal="true"
                    className={styles.modal}
                    role="dialog"
                    onMouseDown={event => event.stopPropagation()}
                >
                    <header className={styles.header}>
                        <div>
                            <div className={styles.brand}>🐧 PINGWINBLOK</div>
                            <h2 className={styles.title}>Snake</h2>
                            <p className={styles.subtitle}>Zrób sobie przerwę i zbieraj punkty!</p>
                        </div>
                        <button aria-label="Zamknij grę" className={styles.close} onClick={this.props.onClose}>×</button>
                    </header>
                    <div className={styles.scoreRow}>
                        <span>WYNIK</span><strong>{this.state.score}</strong>
                    </div>
                    <div className={styles.board} style={{gridTemplateColumns: 'repeat(' + WIDTH + ', 1fr)'}}>
                        {cells}
                        {this.state.status !== 'playing' ? (
                            <div className={styles.overlay}>
                                <strong>{this.state.status === 'over' ? 'Koniec gry!' : 'Pauza'}</strong>
                                <span>{this.state.status === 'over' ? 'Twój wynik: ' + this.state.score : 'Gra jest wstrzymana'}</span>
                                <button className={styles.primaryButton} onClick={this.state.status === 'over' ? this.reset : this.togglePause}>
                                    {this.state.status === 'over' ? 'Zagraj ponownie' : 'Wznów grę'}
                                </button>
                            </div>
                        ) : null}
                    </div>
                    <footer className={styles.footer}>
                        <span>Sterowanie: <b>← ↑ → ↓</b> lub <b>W A S D</b></span>
                        <div className={styles.actions}>
                            <button className={styles.secondaryButton} onClick={this.togglePause}>Pauza</button>
                            <button className={styles.secondaryButton} onClick={this.reset}>Restart</button>
                        </div>
                    </footer>
                    <div className={styles.hint}>Spacja / P — pauza · R — restart · Esc — zamknij</div>
                </section>
            </div>
        );
    }
}

SnakeGame.propTypes = {
    isOpen: PropTypes.bool,
    onClose: PropTypes.func.isRequired
};

SnakeGame.defaultProps = {isOpen: false};

export default SnakeGame;
