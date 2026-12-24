
import React, { Component } from 'react';
import './BingoBoard.css';
import MyButton from '../MyButton/MyButton';
import BingoCage, { ballColor } from '../BingoCage/BingoCage';
import { unlockSound } from '../BingoCage/sound';
import BingoBoardNumber from './BingoBoardNumber/BingoBoardNumber'
import Table from 'react-bootstrap/Table';
import Button from 'react-bootstrap/Button';
import Modal from 'react-bootstrap/Modal';


class bNo {
    number: number
    picked: boolean

    constructor(number: number) {
        this.number = number
        this.picked = false;
    }
}

type BingoBoardState = {
    drawnNumbers: number[],
    boardNumbers: bNo[][],
    lastDrawnNumber: number,
    showResetModal: boolean,
    muted: boolean
};

type BingoBoardProps = {
    getDrawnNumbers: (numbers:number[]) => void
    drawnNumbers: number[]
}

class BingoBoard extends Component<BingoBoardProps, BingoBoardState> {
    rows: number
    columns: number
    amountOfNumbers: number
    cage = React.createRef<BingoCage>()
    drawing = false


    constructor(props: any) {
        super(props);

        this.rows = 10
        this.columns = 9
        this.amountOfNumbers = this.rows * this.columns

        this.state = {
          boardNumbers: this.generateBoardNumbers(this.rows, this.columns),
          drawnNumbers: this.props.drawnNumbers,
          lastDrawnNumber: this.props.drawnNumbers[this.props.drawnNumbers.length - 1] || 0,
          showResetModal: false,
          muted: localStorage.getItem('bingoMuted') === 'true'
        }

        //state is preserved
        if(this.props.drawnNumbers.length > 0) {
          this.state.boardNumbers.forEach(row => {
            row.forEach(item => {
              if(this.state.drawnNumbers.indexOf(item.number) > -1) {
                item.picked = true;
              }
            });
          });
        }



    }

    //to pass drawn numbers to parent
    // TODO: Fixs bug when resetting. Needs to be double clicked before clearing.
    componentDidUpdate = (prevProps:any, prevState:any) => {
        this.props.getDrawnNumbers(this.state.drawnNumbers)
    }

    generateBoardNumbers = (rows: number, columns: number) => {
        var numbers = []
        for (let r = 0; r<rows; r++) {
            numbers[r] = new Array(columns);
            for(let c = 0; c<this.columns; c++) {
                numbers[r][c] = new bNo(r+10*c+1)
            }
        }
        return numbers;
    }

    drawNumber = () => {
        if(this.drawing) return;
        unlockSound()
        do {
            var r = Math.floor(Math.random()*this.rows);
            var c = Math.floor(Math.random()*this.columns);
        }
        while (this.state.boardNumbers[r][c].picked && this.state.drawnNumbers.length !== this.amountOfNumbers)

        if(this.state.drawnNumbers.length === this.amountOfNumbers) {
            alert("All numbers drawn. Resetting...")
            this.resetState();
        } else {
            //the number is shown when its ball has rolled out of the cage
            this.drawing = true
            this.cage.current!.draw(this.state.boardNumbers[r][c].number, () => {
                this.drawing = false
                this.setState((prev, props) => {
                    prev.boardNumbers[r][c].picked = true
                    prev.drawnNumbers.push(prev.boardNumbers[r][c].number)
                    return {
                        boardNumbers: prev.boardNumbers,
                        drawnNumbers: prev.drawnNumbers,
                        lastDrawnNumber: prev.boardNumbers[r][c].number
                    }
                })
            })
        }
    }

    handleCloseResetModal = () => this.setState({showResetModal: false});
    handleOpenResetModal = () => { if(!this.drawing) this.setState({showResetModal: true}) };

    shake = () => {
        unlockSound()
        this.cage.current!.shake()
    }

    toggleSound = () => {
        const muted = !this.state.muted
        localStorage.setItem('bingoMuted', muted + '')
        this.setState({muted})
    }

    resetState = () => {
        this.setState((prev, props) => this.emptyState())
        this.cage.current!.fill([])
    }

    emptyState = () => {
        return {
            boardNumbers: this.generateBoardNumbers(this.rows, this.columns),
            drawnNumbers: [],
            lastDrawnNumber: 0,
            showResetModal: false
        }
    }


    render = () => {
        return (
            <div className="bingoBoard">
                <div className="boardAndCage">
                    <BingoCage ref={this.cage} amountOfNumbers={this.amountOfNumbers} drawnNumbers={this.state.drawnNumbers} muted={this.state.muted}/>
                    <div className={'lastDrawn ' + (this.state.lastDrawnNumber === 0 ? 'invisible' : '')} aria-live="polite">
                        Last drawn number:
                        <span key={this.state.lastDrawnNumber} className="lastDrawnBall" style={{borderColor: ballColor(this.state.lastDrawnNumber || 1)}}>
                            {this.state.lastDrawnNumber}
                        </span>
                    </div>
                    <div className="boardNumbers">
                        <Table className="custom-table">
                            <tbody>
                                {this.state.boardNumbers.map((row, ri) => {
                                    return (
                                        <tr key= {ri}>
                                            {row.map((number, ci) => {
                                                return <BingoBoardNumber key={number.number} number={number.number} picked={number.picked}/>
                                            })}
                                        </tr>
                                    )
        
                                })}
                            </tbody>
                        </Table>
                    </div>
                </div>
                <div className="buttons">
                    <MyButton
                        handleClick ={this.drawNumber}
                        buttonText = "Draw number"
                    ></MyButton>
                    <MyButton
                        handleClick = {this.shake}
                        buttonText = "Shake the bag!"
                    ></MyButton>
                    <MyButton
                        handleClick = {this.toggleSound}
                        buttonText = {this.state.muted ? "Unmute" : "Mute"}
                    ></MyButton>
                    <MyButton
                        handleClick = {this.handleOpenResetModal}
                        buttonText = "Reset"
                    ></MyButton>
                </div>

                <Modal show={this.state.showResetModal} onHide={this.handleCloseResetModal}>
                    <Modal.Header closeButton>
                        <Modal.Title>Check bingo card</Modal.Title>
                    </Modal.Header>
                    <Modal.Body>
                        <p> Are you sure you want to reset the board </p>
                    </Modal.Body>
                    <Modal.Footer>
                        <Button variant="primary" onClick={this.resetState}>
                            Reset board
                        </Button>
                        <Button variant="primary" onClick={this.handleCloseResetModal}>
                            Close
                        </Button>
                    </Modal.Footer>
                </Modal>

            </div>
        )

    }
}

export default BingoBoard;
