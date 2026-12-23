/** The map written in projectMap.json, checked against the rules of the domain. */
import { checkedDocumentMap, type DocumentMap } from '../domain/documentMap.ts'
import data from './projectMap.json'

export const projectMap: DocumentMap = checkedDocumentMap(data as DocumentMap)
