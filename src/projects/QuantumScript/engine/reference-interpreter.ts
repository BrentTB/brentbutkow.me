// Test-only faithful port of the original C++ interpreter (QuantumScript.cpp), kept native-recursive
// on purpose: it is the oracle the bytecode VM is fuzz-checked against, so it must share the
// original's shape, not the VM's. Keep call depth under ~500 when driving it — the recursion
// ceiling this project exists to remove is still here. Values are bigint (the VM's
// arbitrary-precision upgrade) so the two engines agree wherever the original didn't overflow.

interface RefResult {
  output: string
  exitCode: bigint
}

class ReferenceInterpreter {
  private functions: string[] = []
  private functionMap = new Map<string, { idx: number; numInputs: number }>()
  private valueMap: Map<string, bigint>[] = []
  private varSize = 0
  private stackDepth = 0
  private out: string[] = []

  constructor(code: string, argv: bigint[]) {
    this.functions = code.split('\n')
    this.removeCharacters()
    this.setUpVariablesMain(argv)
    this.setUpFunctions()
  }

  run(): RefResult {
    const exitCode = this.mainLoop(0)
    return { output: this.out.join(''), exitCode }
  }

  // Mirrors QuantumScript::removeCharacters — only ' ' is stripped ('\r' too, for LF/CRLF parity).
  private removeCharacters(): void {
    this.functions = this.functions.map((line) => {
      const hash = line.indexOf('#')
      const noComment = hash === -1 ? line : line.slice(0, hash)
      return noComment.replace(/[ \r]/g, '')
    })
  }

  private findNum(fnIdx: number, at: number): { value: bigint; next: number } {
    const line = this.functions[fnIdx]
    let i = at
    const negative = line[i] === '-'
    if (negative) i++
    let value = 0n
    while (i < line.length && line[i] >= '0' && line[i] <= '9') {
      value = value * 10n + BigInt(line.charCodeAt(i) - 48)
      i++
    }
    return { value: negative ? -value : value, next: i }
  }

  // Mirrors the original's period→space trick: the second period of each line becomes ' ' so the
  // decls section ends at find(' ') and the code section starts after it.
  private markSecondPeriod(line: string): string {
    const first = line.indexOf('.')
    const second = line.indexOf('.', first + 1)
    return line.slice(0, second) + ' ' + line.slice(second + 1)
  }

  private setUpVariablesMain(argv: bigint[]): void {
    const num = this.findNum(0, 0)
    this.varSize = Number(num.value)
    this.functions[0] = this.functions[0].slice(num.next)

    const argc = Math.floor(this.functions[0].indexOf('.') / this.varSize)
    this.valueMap = [new Map()]
    for (let i = 0; i < argc; i++) {
      const name = this.functions[0].slice(i * this.varSize, (i + 1) * this.varSize)
      this.valueMap[0].set(name, argv[i] ?? 0n)
    }
    this.functions[0] = this.markSecondPeriod(this.functions[0])
    this.setDeclaredVariables(0)
  }

  private setUpFunctions(): void {
    for (let i = 1; i < this.functions.length; i++) {
      let line = this.functions[i]
      const name = line.slice(0, this.varSize)
      line = line.slice(this.varSize)
      const numInputs = Math.floor(line.indexOf('.') / this.varSize)
      this.functionMap.set(name, { idx: this.functionMap.size + 1, numInputs })
      this.functions[i] = this.markSecondPeriod(line)
    }
  }

  private setUpVariables(fnName: string, carry: bigint[]): void {
    this.valueMap.push(new Map())
    const { idx, numInputs } = this.functionMap.get(fnName) as { idx: number; numInputs: number }
    const line = this.functions[idx]
    for (let i = 0; i < numInputs; i++) {
      this.valueMap[this.stackDepth].set(
        line.slice(i * this.varSize, (i + 1) * this.varSize),
        carry[i]
      )
    }
    this.setDeclaredVariables(idx)
  }

  private setDeclaredVariables(idx: number): void {
    const line = this.functions[idx]
    let on = line.indexOf('.') + 1
    const end = line.indexOf(' ')
    while (on < end) {
      const name = line.slice(on, on + this.varSize)
      const num = this.findNum(idx, on + this.varSize)
      on = num.next
      this.valueMap[this.stackDepth].set(name, num.value)
    }
  }

  private mainLoop(fnIdx: number): bigint {
    const line = this.functions[fnIdx]
    let on = line.indexOf(' ') + 1
    const lastPeriod = line.lastIndexOf('.')
    while (on < lastPeriod) {
      on = this.getValue(fnIdx, on).next
    }
    let value = 0n
    if (lastPeriod + 1 < line.length) {
      const name = line.slice(lastPeriod + 1, lastPeriod + 1 + this.varSize)
      value = this.valueMap[this.stackDepth].get(name) ?? 0n
    }
    this.valueMap.pop()
    return value
  }

  private isAlpha(ch: string): boolean {
    return (ch >= 'a' && ch <= 'z') || (ch >= 'A' && ch <= 'Z')
  }

  private getValue(fnIdx: number, on: number): { value: bigint; next: number } {
    const line = this.functions[fnIdx]
    if (this.isAlpha(line[on])) {
      const name = line.slice(on, on + this.varSize)
      const isFn = this.functionMap.has(name)
      const isVar = this.valueMap[this.stackDepth].has(name)
      if (!isFn && isVar) {
        return {
          value: this.valueMap[this.stackDepth].get(name) as bigint,
          next: on + this.varSize,
        }
      }
      if (isFn && !isVar) return this.callFunction(name, fnIdx, on + this.varSize)
      throw new Error(`reference: '${name}' is not a function nor a variable`)
    }
    return this.operatorValue(line[on], fnIdx, on + 1)
  }

  private getVariable(fnIdx: number, on: number): string {
    const line = this.functions[fnIdx]
    if (this.isAlpha(line[on])) {
      const name = line.slice(on, on + this.varSize)
      if (!this.functionMap.has(name) && this.valueMap[this.stackDepth].has(name)) return name
    }
    throw new Error('reference: the given string is not a variable')
  }

  private operatorValue(
    command: string,
    fnIdx: number,
    on: number
  ): { value: bigint; next: number } {
    const line = this.functions[fnIdx]
    switch (command) {
      case '*':
      case '+':
      case '/':
      case '-':
      case '%': {
        const target = this.getVariable(fnIdx, on)
        on += this.varSize
        const val1 = this.getValue(fnIdx, on)
        const val2 = this.getValue(fnIdx, val1.next)
        let value = 0n
        if (command === '*') value = val1.value * val2.value
        else if (command === '+') value = val1.value + val2.value
        else if (command === '/') value = val1.value / val2.value
        else if (command === '-') value = val1.value - val2.value
        else value = val1.value % val2.value
        this.valueMap[this.stackDepth].set(target, value)
        return { value, next: val2.next }
      }
      case '@': {
        const val = this.getValue(fnIdx, on)
        this.out.push(val.value.toString())
        return val
      }
      case '$': {
        const val = this.getValue(fnIdx, on)
        // (char) cast: the original truncates to 8 bits.
        this.out.push(String.fromCharCode(Number(((val.value % 256n) + 256n) % 256n)))
        return val
      }
      case '>':
      case '<': {
        const cond = this.getValue(fnIdx, on)
        on = cond.next
        const lastPeriod = line.lastIndexOf('.')
        let endIf = -1
        let hasElse = -1
        let startCount = 0
        for (let i = on; i < lastPeriod; i++) {
          const ch = line[i]
          if (ch === '>' || ch === '<') startCount++
          else if (ch === '|') {
            if (startCount > 0) startCount--
            else {
              endIf = i + 1
              break
            }
          } else if (ch === ':') {
            if (startCount === 0) {
              if (hasElse !== -1)
                throw new Error('reference: too many : symbols in one if statement')
              hasElse = i + 1
            }
          }
        }
        if (startCount !== 0 || endIf === -1) {
          throw new Error('reference: if statement without a corresponding | symbol')
        }
        let at: number
        let end: number
        if ((command === '>' && cond.value > 0n) || (command === '<' && cond.value <= 0n)) {
          at = on
          end = hasElse !== -1 ? hasElse - 1 : endIf - 1
        } else {
          at = hasElse !== -1 ? hasElse : endIf - 1
          end = endIf - 1
        }
        let value = 0n
        while (at < end) {
          const res = this.getValue(fnIdx, at)
          value = res.value
          at = res.next
        }
        if (at !== end) throw new Error('reference: if statement ended in an impossible location')
        return { value, next: endIf }
      }
      case '=': {
        const target = this.getVariable(fnIdx, on)
        const val = this.getValue(fnIdx, on + this.varSize)
        this.valueMap[this.stackDepth].set(target, val.value)
        return val
      }
      default:
        throw new Error(`reference: unknown command '${command}'`)
    }
  }

  private callFunction(fnName: string, fnIdx: number, on: number): { value: bigint; next: number } {
    const { idx, numInputs } = this.functionMap.get(fnName) as { idx: number; numInputs: number }
    const vals: bigint[] = []
    while (vals.length !== numInputs) {
      const next = this.getValue(fnIdx, on)
      vals.push(next.value)
      on = next.next
    }
    this.stackDepth++
    this.setUpVariables(fnName, vals)
    const value = this.mainLoop(idx)
    this.stackDepth--
    return { value, next: on }
  }
}

export function runReference(source: string, args: bigint[]): RefResult {
  return new ReferenceInterpreter(source, args).run()
}
